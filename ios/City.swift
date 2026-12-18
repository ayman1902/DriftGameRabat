import SceneKit

struct Region: Decodable {
    let x, z, radius: Float
    let start, count: Int
}
struct Vehicle: Decodable {
    let name: String
    let air: Bool
    let id, start, count: Int
}
struct Place: Decodable {
    let name: String
    let x, z, yaw: Float
}
struct MapData: Decodable {
    let vehicles: [Vehicle]
    let chunks: [Region]
    let obstacles, lands: [[Float]]
    let places: [Place]
}

final class City {
    let scene = SCNScene()
    let data: MapData
    private let packed: Data
    private var tiles = [Int: SCNNode]()
    private var spatial = [Int: [Int]]()
    private var last = SCNVector3(1e6,0,0)
    private let paint = SCNMaterial()
    private let root = SCNNode()
    private let camera = SCNNode()
    private var reach: Float = 8

    init() throws {
        let path = Bundle.main.bundleURL.appendingPathComponent("Rabat")
        data = try JSONDecoder().decode(MapData.self, from: Data(contentsOf: path.appendingPathComponent("map.json")))
        packed = try Data(contentsOf: path.appendingPathComponent("scene.bin"), options: .mappedIfSafe)
        paint.lightingModel = .constant
        paint.isDoubleSided = true
        scene.background.contents = UIColor(red: 0.45, green: 0.72, blue: 0.91, alpha: 1)
        scene.fogColor = UIColor(red: 0.87, green: 0.85, blue: 0.81, alpha: 1)
        scene.rootNode.addChildNode(root)
        let lens = SCNCamera()
        lens.fieldOfView = 60
        lens.zNear = 0.15
        lens.zFar = 4000
        camera.camera = lens
        scene.rootNode.addChildNode(camera)
        let sea = SCNFloor()
        sea.reflectivity = 0
        sea.firstMaterial?.lightingModel = .constant
        sea.firstMaterial?.diffuse.contents = UIColor(red: 0.08, green: 0.42, blue: 0.6, alpha: 1)
        let water = SCNNode(geometry: sea)
        water.position.y = -1
        scene.rootNode.addChildNode(water)
        for (i,b) in data.obstacles.enumerated() {
            for u in cell(b[0])...cell(b[2]) {
                for v in cell(b[1])...cell(b[3]) { spatial[u*4096+v, default: []].append(i) }
            }
        }
    }

    private func cell(_ x: Float) -> Int { Int(floor(x/80)) }
    private func inside(_ poly: [Float], _ x: Float, _ z: Float, _ first: Int) -> Bool {
        var result = false
        var j = poly.count-2
        for i in stride(from: first, to: poly.count, by: 2) {
            let a = poly[i+1], b = poly[j+1]
            if (a > z) != (b > z) && x < (poly[j]-poly[i])*(z-a)/(b-a)+poly[i] { result.toggle() }
            j = i
        }
        return result
    }
    func blocked(_ p: Motion, air: Bool) -> Bool {
        if air && p.y < 2 { return true }
        if !air && !data.lands.contains(where: { inside($0,p.x,p.z,0) }) { return true }
        for i in spatial[cell(p.x)*4096+cell(p.z)] ?? [] {
            let b = data.obstacles[i]
            if p.y < b[4] && p.x >= b[0] && p.x <= b[2] && p.z >= b[1] && p.z <= b[3] && inside(b,p.x,p.z,5) { return true }
        }
        return false
    }

    private func mesh(_ start: Int, _ count: Int) -> SCNGeometry {
        let bytes = packed.subdata(in: start..<(start + count*24))
        func source(_ semantic: SCNGeometrySource.Semantic, _ offset: Int) -> SCNGeometrySource {
            SCNGeometrySource(data: bytes, semantic: semantic, vectorCount: count, usesFloatComponents: true,
                              componentsPerVector: 3, bytesPerComponent: 4, dataOffset: offset, dataStride: 24)
        }
        let indices = Array(UInt32(0)..<UInt32(count))
        let faces = SCNGeometryElement(indices: indices, primitiveType: .triangles)
        let geo = SCNGeometry(sources: [source(.vertex,0),source(.color,12)], elements: [faces])
        geo.materials = [paint]
        return geo
    }

    func select(_ v: Vehicle) {
        let geo = mesh(v.start,v.count)
        root.geometry = geo
        let size = geo.boundingBox
        reach = v.air ? max(22, (size.max.z-size.min.z)*1.65, (size.max.x-size.min.x)*1.45) : 7.8
        scene.fogStartDistance = v.air ? 450 : 170
        scene.fogEndDistance = v.air ? 1380 : 540
        camera.camera?.zNear = v.air ? 1.2 : 0.18
        last.x = 1e6
    }
    func display(_ p: Motion, air: Bool, orbit: Float = 0) {
        root.position = SCNVector3(p.x,p.y,p.z)
        root.eulerAngles = SCNVector3(p.pitch,p.yaw,p.bank)
        let yaw = p.yaw + orbit
        let h = air ? p.pitch : 0
        let back = reach*cos(h)
        let rise: Float = air ? reach*0.23 : 2.6
        camera.position = SCNVector3(p.x+back*sin(yaw), max(1.5,p.y+rise-reach*sin(h)), p.z+back*cos(yaw))
        let ahead: Float = air ? reach*0.6 : 4.5
        camera.look(at: SCNVector3(p.x-ahead*sin(yaw),p.y+(air ? ahead*sin(h) : 0.7),p.z-ahead*cos(yaw)))
        if hypot(p.x-last.x,p.z-last.z) < 65 { return }
        last = root.position
        let radius: Float = air ? 1500 : 610
        for (i,r) in data.chunks.enumerated() {
            if hypot(r.x-p.x,r.z-p.z) < radius+r.radius {
                if tiles[i] == nil {
                    let node = SCNNode(geometry: mesh(r.start,r.count))
                    scene.rootNode.addChildNode(node)
                    tiles[i] = node
                }
            } else { tiles.removeValue(forKey: i)?.removeFromParentNode() }
        }
    }
}
