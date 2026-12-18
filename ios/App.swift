import UIKit
import AVFoundation
import SceneKit

@main
final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication, didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        window.rootViewController = Game()
        self.window = window
        window.makeKeyAndVisible()
        return true
    }
    func applicationWillResignActive(_ application: UIApplication) {
        (window?.rootViewController as? Game)?.showMenu()
    }
}

private let coral = UIColor(red: 0.94, green: 0.23, blue: 0.14, alpha: 1)
private let ink = UIColor(red: 0.04, green: 0.07, blue: 0.11, alpha: 0.86)

final class Stick: UIView {
    let thumb = UIView()
    var x: Float = 0, y: Float = 0
    override init(frame: CGRect) {
        super.init(frame: frame)
        backgroundColor = ink.withAlphaComponent(0.46)
        layer.cornerRadius = 63
        layer.borderColor = UIColor.white.withAlphaComponent(0.6).cgColor
        layer.borderWidth = 1
        thumb.frame = CGRect(x: 42,y: 42,width: 42,height: 42)
        thumb.backgroundColor = .white
        thumb.layer.cornerRadius = 21
        thumb.isUserInteractionEnabled = false
        addSubview(thumb)
        accessibilityLabel = "Direction"
    }
    required init?(coder: NSCoder) { fatalError() }
    func reset() { x = 0; y = 0; thumb.center = CGPoint(x: 63,y: 63) }
    private func set(_ t: Set<UITouch>) {
        guard let pt = t.first?.location(in: self) else { return }
        let dx = pt.x-63, dy = pt.y-63
        let r = max(46,hypot(dx,dy))
        x = -Float(dx/r)
        y = -Float(dy/r)
        thumb.center = CGPoint(x: 63+46*dx/r,y: 63+46*dy/r)
    }
    override func touchesBegan(_ t: Set<UITouch>, with e: UIEvent?) { set(t) }
    override func touchesMoved(_ t: Set<UITouch>, with e: UIEvent?) { set(t) }
    override func touchesEnded(_ t: Set<UITouch>, with e: UIEvent?) { reset() }
    override func touchesCancelled(_ t: Set<UITouch>, with e: UIEvent?) { reset() }
}

final class Game: UIViewController {
    private var city: City!
    private let scene = SCNView()
    private var p = Motion()
    private let stick = Stick(frame: .zero)
    private let menu = UIView(), controls = UIView()
    private let titleText = UILabel(), model = UILabel(), details = UILabel(), status = UILabel(), credits = UILabel()
    private let gas = UIButton(), brake = UIButton(), hand = UIButton()
    private var selected = 0
    private var vehicle: Vehicle { city.data.vehicles[selected] }
    private var link: CADisplayLink?
    private var elapsed = 0.0, previous = 0.0
    private var entered = false
    private var engine: AVAudioPlayer?
    private var airSound: Bool?
    private var buttons = [UIButton]()
    private var record = UserDefaults.standard.integer(forKey: "best")
    override var prefersStatusBarHidden: Bool { true }
    override var prefersHomeIndicatorAutoHidden: Bool { true }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .landscape }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = ink
        do { city = try City() } catch {
            status.text = "Rabat · Données de jeu indisponibles"
            status.textColor = .white
            status.frame = view.bounds
            status.textAlignment = .center
            view.addSubview(status)
            return
        }
        scene.scene = city.scene
        scene.preferredFramesPerSecond = 60
        scene.antialiasingMode = .none
        scene.isPlaying = true
        view.addSubview(scene)
        view.addSubview(controls)
        view.addSubview(menu)
        controls.addSubview(stick)
        menu.backgroundColor = ink
        menu.layer.cornerRadius = 22
        for label in [titleText,model,details,credits,status] {
            label.textColor = .white
            label.font = .systemFont(ofSize: 15,weight: .bold)
            (label === status ? controls : menu).addSubview(label)
        }
        titleText.text = "RABAT RUSH"
        titleText.font = .italicSystemFont(ofSize: 30)
        titleText.textColor = .white
        details.textColor = .systemOrange
        model.font = .systemFont(ofSize: 21,weight: .heavy)
        model.adjustsFontSizeToFitWidth = true
        credits.font = .systemFont(ofSize: 10,weight: .medium)
        credits.textColor = .lightGray
        credits.text = "Carte © OpenStreetMap contributors · ODbL"
        status.backgroundColor = ink
        status.textAlignment = .center
        status.font = .monospacedDigitSystemFont(ofSize: 14,weight: .bold)
        status.layer.cornerRadius = 12
        status.clipsToBounds = true
        for (i,name) in ["‹","›","JOUER","Drift Park","Auto / Jet","Pause","↻","Changer"].enumerated() {
            let b = UIButton()
            buttons.append(b)
            configure(b, name, i < 5 ? menu : controls)
            b.tag = i
            b.addTarget(self, action: #selector(tap(_:)), for: .touchUpInside)
        }
        buttons[2].backgroundColor = coral
        configure(gas,"GAZ",controls)
        configure(brake,"FREIN",controls)
        configure(hand,"DRIFT",controls)
        gas.backgroundColor = coral
        selected = min(max(0,UserDefaults.standard.integer(forKey:"vehicle")), city.data.vehicles.count-1)
        spawn()
        showMenu()
        link = CADisplayLink(target: self, selector: #selector(frame(_:)))
        link?.preferredFramesPerSecond = 60
        link?.add(to: .main, forMode: .common)
    }
    private func configure(_ b: UIButton, _ name: String, _ parent: UIView) {
        b.setTitle(name,for: .normal)
        b.setTitleColor(.white, for: .normal)
        b.setTitleColor(.systemYellow, for: .highlighted)
        b.backgroundColor = UIColor(red: 0.13,green: 0.17,blue: 0.22,alpha: 0.87)
        b.titleLabel?.font = .systemFont(ofSize: 15,weight: .heavy)
        b.layer.cornerRadius = 13
        b.isExclusiveTouch = false
        parent.addSubview(b)
    }
    override func viewDidLayoutSubviews() {
        super.viewDidLayoutSubviews()
        guard buttons.count == 8 else { return }
        scene.frame = view.bounds
        scene.contentScaleFactor = min(2,UIScreen.main.scale)
        let safe = view.safeAreaLayoutGuide.layoutFrame
        controls.frame = safe
        let w = safe.width,h = safe.height
        menu.frame = CGRect(x: safe.minX+12, y: safe.midY-147, width: 320,height: 294)
        titleText.frame = CGRect(x:20,y:14,width:280,height:36)
        details.frame = CGRect(x:20,y:52,width:280,height:20)
        model.frame = CGRect(x:64,y:86,width:192,height:43)
        model.textAlignment = .center
        credits.frame = CGRect(x:20,y:257,width:282,height:22)
        for (i,r) in [
            CGRect(x:12,y:86,width:46,height:44),CGRect(x:262,y:86,width:46,height:44),
            CGRect(x:16,y:142,width:288,height:52),CGRect(x:16,y:204,width:138,height:45),
            CGRect(x:166,y:204,width:138,height:45),CGRect(x:w-86,y:10,width:82,height:44),
            CGRect(x:w-140,y:10,width:48,height:44),CGRect(x:4,y:10,width:90,height:44)
        ].enumerated() { buttons[i].frame = r }
        status.frame = CGRect(x:w/2-120,y:12,width:240,height:40)
        stick.frame = CGRect(x:18,y:h-142,width:126,height:126)
        gas.frame = CGRect(x:w-90,y:h-128,width:82,height:116)
        brake.frame = CGRect(x:w-181,y:h-82,width:82,height:70)
        hand.frame = CGRect(x:w-181,y:h-151,width:82,height:60)
    }
    private func spawn(park: Bool = false) {
        let loc = park ? city.data.places.last! : city.data.places[0]
        p = Motion()
        p.x = loc.x; p.z = loc.z; p.yaw = loc.yaw
        p.y = vehicle.air ? 390 : 0.11
        if vehicle.air { p.speed = 138; p.throttle = 0.5 }
        city.select(vehicle)
        stick.reset()
        model.text = vehicle.name
        hand.setTitle(vehicle.air ? "BOOST" : "DRIFT",for: .normal)
        brake.setTitle(vehicle.air ? "GAZ −" : "FREIN",for: .normal)
        gas.setTitle(vehicle.air ? "GAZ +" : "GAZ",for: .normal)
        details.text = vehicle.air ? "VOL LIBRE   /   RABAT" : "CORNICHE   /   RECORD  \(record)"
        UserDefaults.standard.set(selected,forKey:"vehicle")
        entered = false
    }
    func showMenu() {
        guard city != nil, buttons.count == 8 else { return }
        stick.reset()
        for b in [gas,brake,hand] { b.cancelTracking(with: nil) }
        engine?.pause()
        controls.isHidden = true
        menu.isHidden = false
        buttons[2].setTitle(entered ? "REPRENDRE" : "JOUER", for: .normal)
        city.display(p,air:vehicle.air,orbit: -0.78)
        UIApplication.shared.isIdleTimerDisabled = false
    }
    private func play() {
        if airSound != vehicle.air {
            let sound = vehicle.air ? "jet.wav" : "car.wav"
            let url = Bundle.main.bundleURL.appendingPathComponent("Rabat").appendingPathComponent(sound)
            engine = try? AVAudioPlayer(contentsOf: url)
            engine?.enableRate = true
            engine?.numberOfLoops = -1
            engine?.volume = 0.18
            airSound = vehicle.air
        }
        engine?.play()
        controls.isHidden = false
        menu.isHidden = true
        previous = 0; elapsed = 0
        entered = true
        UIApplication.shared.isIdleTimerDisabled = true
    }
    @objc private func tap(_ b: UIButton) {
        switch b.tag {
        case 0,1:
            let n = city.data.vehicles.count
            selected = (selected+n+(b.tag == 0 ? -1 : 1)) % n
            spawn(); showMenu()
        case 2: play()
        case 3:
            if vehicle.air { selected = 6 }
            spawn(park:true); play()
        case 4,7:
            let air = vehicle.air
            selected = city.data.vehicles.firstIndex { $0.air != air } ?? 0
            spawn()
            if b.tag == 4 { showMenu() } else { play() }
        case 5: showMenu()
        default: spawn(); play()
        }
    }
    @objc private func frame(_ l: CADisplayLink) {
        guard menu.isHidden else { return }
        let id = Int32(vehicle.id)
        if previous > 0 { elapsed += min(0.08,l.timestamp-previous) }
        previous = l.timestamp
        let dt = 1.0/120.0
        let air = vehicle.air
        let pedal: Float = brake.isHighlighted ? -1 : (gas.isHighlighted ? 1 : 0)
        while elapsed >= dt {
            elapsed -= dt
            let before = p
            let cmd: Int32 = hand.isHighlighted ? 1 : 0
            if air {
                flightStep(&p, Float(dt),stick.x,stick.y,pedal,cmd,id)
            } else {
                driveStep(&p, Float(dt),stick.x,pedal,cmd,id)
            }
            if city.blocked(p,air:air) || abs(p.x)>8600 || abs(p.z)>9200 || p.y>2700 {
                if air { spawn(); break }
                p = before; p.speed *= -0.16; p.side = 0; p.spin = 0
            }
        }
        let rpm: Float = air ? p.throttle : min(1,abs(p.speed)/46+max(0,p.throttle)*0.19)
        engine?.rate = 0.66 + rpm * 1.32
        engine?.volume = 0.17 + rpm * 0.29
        if Int(p.score) > record {
            record = Int(p.score)
            UserDefaults.standard.set(record,forKey:"best")
        }
        let readout = air ? "\(Int(p.y)) m" : "DRIFT \(Int(p.score))"
        status.text = "\(Int(abs(p.speed)*3.6)) km/h    \(readout)"
        city.display(p,air:air)
    }
}
