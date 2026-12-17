using System;
using System.Drawing;
using System.IO;
using System.Linq;
using System.Reflection;
using System.Runtime.CompilerServices;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("Rabat Rush")]
[assembly: AssemblyProduct("Rabat Rush")]

internal static class Program {
    [DllImport("user32.dll")]
    private static extern bool SetProcessDPIAware();
    public static readonly string Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "DriftRabat");
    public static bool Testing;
    public static string Output = Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"output","laptop");
    public static byte[] Resource(string id) {
        using (var stream = Assembly.GetExecutingAssembly().GetManifestResourceStream(id))
        using (var buffer = new MemoryStream()) {
            stream.CopyTo(buffer);
            return buffer.ToArray();
        }
    }
    private static Assembly Resolve(object sender, ResolveEventArgs args) {
        var name = new AssemblyName(args.Name).Name;
        if (name == "Microsoft.Web.WebView2.Core") return Assembly.Load(Resource("Core"));
        if (name == "Microsoft.Web.WebView2.WinForms") return Assembly.Load(Resource("Forms"));
        return null;
    }
    public static void Error(Exception e) {
        Environment.ExitCode = 1;
        if (Testing) File.WriteAllText(Path.Combine(Output,"failure.txt"),e.ToString());
        else MessageBox.Show("Rabat Rush could not start.\n\n" + e.GetBaseException().Message +
            "\n\nYou can also open project\\Rabat Rush.html in Edge.", "Rabat Rush",MessageBoxButtons.OK,MessageBoxIcon.Error);
    }

    [STAThread]
    public static void Main(string[] args) {
        Testing = args.Contains("--smoke-test");
        if (Testing) Directory.CreateDirectory(Output);
        AppDomain.CurrentDomain.AssemblyResolve += Resolve;
        SetProcessDPIAware();
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try { Start(); } catch(Exception ex) { Error(ex); }
    }
    [MethodImpl(MethodImplOptions.NoInlining)]
    private static void Start() {
        var folder = Path.Combine(Data, "sdk-1.0.4370.26");
        Directory.CreateDirectory(folder);
        var path = Path.Combine(folder, "WebView2Loader.dll");
        var bytes = Resource("Loader");
        if (!File.Exists(path) || !File.ReadAllBytes(path).SequenceEqual(bytes)) File.WriteAllBytes(path,bytes);
        CoreWebView2Environment.SetLoaderDllFolderPath(folder);
        Application.Run(new GameWindow());
    }
}

internal sealed class GameWindow : Form {
    private readonly WebView2 view;
    private bool full;
    private Rectangle oldBounds;
    private FormWindowState oldState;
    private bool testingStarted;
    public GameWindow() {
        Text = "RABAT RUSH   •   Agdal";
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        BackColor = Color.FromArgb(23,21,42);
        MinimumSize = new Size(830,535);
        ClientSize = new Size(1280,720);
        StartPosition = FormStartPosition.Manual;
        var monitor = Screen.FromPoint(Cursor.Position);
        var area = monitor.WorkingArea;
        Size = new Size(Math.Min(Width, area.Width), Math.Min(Height, area.Height));
        Location = new Point(area.X+(area.Width-Width)/2,area.Y+(area.Height-Height)/2);
        if (Program.Testing) {
            ShowInTaskbar = false;
            Location = new Point(-8000, -8000);
        }
        view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = BackColor };
        Controls.Add(view);
        ToggleFullscreen();
        Shown += LoadGame;
    }
    private void ToggleFullscreen() {
        if (!full) {
            oldState = WindowState;
            oldBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            Rectangle screen = Program.Testing ? new Rectangle(-8000,-8000,1920,1080) : Screen.FromRectangle(Bounds).Bounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = screen;
        } else {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = oldBounds;
            WindowState = oldState;
        }
        full = !full;
        if (Visible) view.Focus();
    }
    // Photo mode sends a PNG; it goes to a fixed folder under Pictures.
    private void SavePhoto(string base64) {
        try {
            var bytes = Convert.FromBase64String(base64);
            if (bytes.Length < 8 || bytes[0] != 0x89 || bytes[1] != 'P' || bytes[2] != 'N' || bytes[3] != 'G') return;
            var folder = Program.Testing ? Program.Output : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.MyPictures), "Rabat Rush");
            Directory.CreateDirectory(folder);
            var name = Program.Testing ? "photo.png" : "Rabat Rush " + DateTime.Now.ToString("yyyy-MM-dd HH-mm-ss-fff") + ".png";
            File.WriteAllBytes(Path.Combine(folder, name), bytes);
        } catch (Exception e) { if (Program.Testing) Program.Error(e); }
    }
    private async void LoadGame(object sender, EventArgs e) {
        try {
            if (Program.Testing) {
                if (!full || FormBorderStyle != FormBorderStyle.None) throw new Exception("Fullscreen startup failed");
                ToggleFullscreen();
                if (full || FormBorderStyle != FormBorderStyle.Sizable) throw new Exception("Windowed restore failed");
                ToggleFullscreen();
            }
            // Tests start from default preferences.
            if(Program.Testing) try { Directory.Delete(Path.Combine(Program.Data,"TestProfile"),true); } catch(IOException) {} catch(UnauthorizedAccessException) {}
            // A game may make sound from its first frame, controller players included.
            var options = new CoreWebView2EnvironmentOptions("--autoplay-policy=no-user-gesture-required");
            var env = await CoreWebView2Environment.CreateAsync(null,Path.Combine(Program.Data,Program.Testing ? "TestProfile" : "Profile"),options);
            await view.EnsureCoreWebView2Async(env);
            var core = view.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsSwipeNavigationEnabled = false;
            core.Settings.IsPinchZoomEnabled = false;
            // Serve the game from a local virtual host: NavigateToString is
            // capped at 2 MB, and a real origin keeps localStorage (chosen
            // quarter, settings) and allows the game's own reloads.
            const string origin = "https://rabat-rush.game/";
            core.NavigationStarting += (s,a) => {
                if (!a.Uri.StartsWith(origin)) a.Cancel = true;
            };
            core.NewWindowRequested += (s,a) => { a.Handled = true; };
            core.WebMessageReceived += (s,a) => {
                string message = a.TryGetWebMessageAsString();
                if (message == "fullscreen") BeginInvoke((Action)ToggleFullscreen);
                if (message == "exit") BeginInvoke((Action)Close);
                if (message != null && message.StartsWith("photo:")) SavePhoto(message.Substring(6));
            };
            if (Program.Testing) core.NavigationCompleted += (s,a) => {
                if(!testingStarted) { testingStarted = true; BeginInvoke((Action)CheckGame); }
            };
            if(Program.Testing)core.IsMuted=true;
            string game = Encoding.UTF8.GetString(Program.Resource("Game")).TrimStart('\uFEFF');
            string site = Path.Combine(Program.Data, "Game");
            Directory.CreateDirectory(site);
            File.WriteAllText(Path.Combine(site, "index.html"), game.Replace("<html lang=", "<html data-runtime='windows' lang="), new UTF8Encoding(false));
            core.SetVirtualHostNameToFolderMapping("rabat-rush.game", site, CoreWebView2HostResourceAccessKind.Deny);
            core.Navigate(origin + "index.html");
            view.Focus();
        } catch (Exception ex) { Program.Error(ex); Close(); }
    }

    // Match key holds to simulated time, including when the driver is
    // compiling shaders or the desktop is busy.
    private async Task HoldFor(int milliseconds) {
        var core = view.CoreWebView2;
        var time = "Math.round(1000*Number(document.getElementById('view').dataset.time))";
        int first = Int32.Parse(await core.ExecuteScriptAsync(time));
        for(int n=0;n<120;n++){
            await Task.Delay(65);
            if(Int32.Parse(await core.ExecuteScriptAsync(time))-first>=milliseconds) return;
        }
        string state = await core.ExecuteScriptAsync("(window.smokeError||'')+' '+document.getElementById('stat').textContent+' | paused menu '+!document.getElementById('menu').hidden+' | time '+document.getElementById('view').dataset.time");
        throw new Exception("Simulation stopped during a "+milliseconds+" ms input check: "+state);
    }

    private async void CheckGame() {
        var core = view.CoreWebView2;
        try {
            if(File.Exists(Path.Combine(Program.Output,"failure.txt")))File.Delete(Path.Combine(Program.Output,"failure.txt"));
            await Task.Delay(3000);
            var title=await core.ExecuteScriptAsync("!document.querySelector('#home').hidden && document.querySelector('#hud').hidden && !document.querySelector('#view').dataset.time");
            if(title!="true") throw new Exception("Expected a stationary title screen");
            await Task.Delay(900); // the loading screen fades out
            using(var shot=File.Create(Path.Combine(Program.Output,"title.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("document.getElementById('browse').click();document.getElementById('lineup').children[10].click();document.getElementById('choose').click()");
            await Task.Delay(420);
            if(await core.ExecuteScriptAsync("document.querySelector('#home').hidden || document.querySelector('#startModes').hidden")!="false") throw new Exception("Garage skipped menu");
            using(var shot=File.Create(Path.Combine(Program.Output,"jet-title.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("document.getElementById('browse').click();document.getElementById('lineup').children[0].click();document.getElementById('choose').click();document.getElementById('play').click()");
            await Task.Delay(620);
            // A first run shows the short guide over the game: it must be there, then close.
            var guided=await core.ExecuteScriptAsync("(()=>{const g=document.getElementById('guideCard');const open=g.open;if(open)g.close();return open})()");
            if(guided!="true") throw new Exception("First-time guide missing");
            string state = await core.ExecuteScriptAsync(@"(() => {
              window.addEventListener('error',e=>{window.smokeError=e.message+' '+(e.error?.stack||'')});
              const canvas=document.querySelector('#view');
              if(!canvas)return {error:document.body.innerText.slice(0,256),url:location.href.slice(0,48)};
              const gl=canvas.getContext('webgl2');
              const info=gl && gl.getExtension('WEBGL_debug_renderer_info');
              return {ready:document.querySelector('#loading').hidden, message:document.querySelector('#loading').innerText,
                cars:+canvas.dataset.traffic,walkers:+canvas.dataset.people,size:[canvas.width,canvas.height],profile:document.querySelector('#platform').textContent,quality:document.querySelector('#quality').textContent,gpu:info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
                location:document.querySelector('#location').innerText};
            })()");
            File.WriteAllText(Path.Combine(Program.Output,"startup.json"),state);
            using (var shot = File.Create(Path.Combine(Program.Output,"laptop.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            if (!state.Contains("\"ready\":true") || !state.Contains("Laptop edition") || !state.Contains("1920,1080")) throw new Exception(state);
            string route = await core.ExecuteScriptAsync(@"(()=>{
                const el=id=>document.getElementById(id);
                el('pause').click();el('openMap').click();el('zin').click();
                const a=el('atlas'),r=a.getBoundingClientRect();
                for(let type of ['pointerdown','pointerup'])a.dispatchEvent(new PointerEvent(type,{clientX:r.left+r.width*.43,clientY:r.top+r.height*.52}));
                const pin=el('summary').textContent;
                el('clear').click();el('fit').click();el('places').children[2].click();
                const road=el('summary').textContent;
                el('startRoute').click();
                return [pin,road,el('menu').hidden,el('view').dataset.traffic,el('view').dataset.people];
            })()");
            await Task.Delay(300);
            using (var shot = File.Create(Path.Combine(Program.Output,"route.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyY'}))");
            await HoldFor(380);
            using(var shot=File.Create(Path.Combine(Program.Output,"night.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("for(let i=0;i<3;i++)window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyY'}))");
            await core.ExecuteScriptAsync("window.dispatchEvent(new KeyboardEvent('keydown',{code:'KeyW'}));window.dispatchEvent(new KeyboardEvent('keydown',{code:'ShiftLeft'}))");
            await HoldFor(1400);
            if(!(await core.ExecuteScriptAsync("document.getElementById('nitro').textContent")).Contains("ACTIVE")) throw new Exception("Nitro inactive");
            using(var shot=File.Create(Path.Combine(Program.Output,"nitro.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("window.dispatchEvent(new KeyboardEvent('keyup',{code:'ShiftLeft'}))");
            var speed = await core.ExecuteScriptAsync("Number(document.getElementById('num').textContent)");
            await core.ExecuteScriptAsync("window.key=(code,type='keydown')=>window.dispatchEvent(new KeyboardEvent(type,{code}));key('KeyS');key('KeyC');key('KeyC')");
            // From ~137 km/h after nitro, a 13 m/s2 service stop takes ~2.9 s.
            await HoldFor(3200);
            var stopped=await core.ExecuteScriptAsync("Number(document.getElementById('num').textContent)");
            using(var shot=File.Create(Path.Combine(Program.Output,"driver.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyS','keyup');key('KeyW','keyup');key('KeyC');document.querySelector('[aria-label=Motorbike]').click()");
            await core.ExecuteScriptAsync("key('KeyW');key('KeyX')");
            await HoldFor(1700);
            using(var shot=File.Create(Path.Combine(Program.Output,"wheelie.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyW','keyup');key('KeyX','keyup')");
            var bike = await core.ExecuteScriptAsync("document.getElementById('stat').textContent");
            await core.ExecuteScriptAsync("document.querySelector('[aria-label=Jet]').click()");
            await HoldFor(130);
            if(!(await core.ExecuteScriptAsync("document.getElementById('stat').textContent")).Contains("RAPTOR")) throw new Exception("Browsing changed the remembered jet");
            var startAltitude = await core.ExecuteScriptAsync("Number(document.getElementById('view').dataset.altitude)");
            await core.ExecuteScriptAsync("key('ArrowLeft');key('ArrowDown')");
            await HoldFor(1550);
            string high=await core.ExecuteScriptAsync("Number(document.getElementById('view').dataset.altitude)");
            int bank=Int32.Parse(await core.ExecuteScriptAsync("Math.round(Number(document.getElementById('view').dataset.roll)*57.3)"));
            if(bank<35 || Int32.Parse(high)<Int32.Parse(startAltitude)+15) throw new Exception("Simultaneous bank and climb failed");
            await core.ExecuteScriptAsync("key('ArrowLeft','keyup');key('ArrowDown','keyup');key('KeyX')");
            // The jet holds its bank and climb: level out before diving.
            await HoldFor(2600);
            high=await core.ExecuteScriptAsync("Number(document.getElementById('view').dataset.altitude)");
            await core.ExecuteScriptAsync("key('KeyX','keyup');key('ArrowUp')");
            string low=high;
            int descent=0;
            for(int k=0;k<60;k++){
                await Task.Delay(140);
                low=await core.ExecuteScriptAsync("Number(document.getElementById('view').dataset.altitude)");
                descent=Int32.Parse(await core.ExecuteScriptAsync("Number(document.getElementById('view').dataset.climb)"));
                if(descent<-5 && Int32.Parse(low)<Int32.Parse(high)-6)break;
            }
            await core.ExecuteScriptAsync("key('ArrowUp','keyup')");
            var jet = await core.ExecuteScriptAsync("document.getElementById('stat').textContent");
            await core.ExecuteScriptAsync("key('KeyR');key('KeyQ')");
            await HoldFor(1080);
            var roll = await core.ExecuteScriptAsync("Math.round(Math.abs(Number(document.getElementById('view').dataset.roll))*57.3)");
            using(var shot=File.Create(Path.Combine(Program.Output,"acro.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyQ','keyup');key('KeyZ')");
            await HoldFor(680);
            var energy = await core.ExecuteScriptAsync("document.getElementById('energy').hidden ? '' : document.getElementById('energy').textContent");
            if(!energy.Contains("ENERGY -") || !(await core.ExecuteScriptAsync("document.getElementById('flightState').textContent")).Contains("AIR BRAKE"))
                throw new Exception("Fighter airbrake or energy display failed: "+energy);
            await core.ExecuteScriptAsync("key('KeyZ','keyup');key('KeyJ')");
            await HoldFor(260);
            using(var shot=File.Create(Path.Combine(Program.Output,"runway.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyJ','keyup');key('KeyL')");
            await HoldFor(400);
            if(!((await core.ExecuteScriptAsync("document.getElementById('airInfo').textContent")).Contains("GEAR DOWN")))
                throw new Exception("Landing gear or approach display unavailable");
            using(var shot=File.Create(Path.Combine(Program.Output,"approach.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyL','keyup')");
            await core.ExecuteScriptAsync("document.getElementById('pause').click()");
            var fps = await core.ExecuteScriptAsync("document.getElementById('performance').textContent");
            await core.ExecuteScriptAsync("document.getElementById('places').lastElementChild.click();document.getElementById('jump').click();key('KeyW')");
            await HoldFor(2650);
            await core.ExecuteScriptAsync("key('KeyA');key('Space')");
            await HoldFor(340);
            await core.ExecuteScriptAsync("key('Space','keyup')");
            // In Realistic mode a reversal near peak slip can straighten
            // the car. Let the slide settle under power before changing lock.
            await HoldFor(2450);
            string drift = await core.ExecuteScriptAsync("document.getElementById('trip').textContent");
            using (var shot = File.Create(Path.Combine(Program.Output,"drift.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyA','keyup');key('KeyD')");
            await HoldFor(1750);
            string combo = await core.ExecuteScriptAsync("document.getElementById('trip').textContent");
            await core.ExecuteScriptAsync("key('KeyD','keyup');key('KeyW','keyup');key('KeyN');document.getElementById('pause').click()");
            string driftFps = await core.ExecuteScriptAsync("document.getElementById('performance').textContent");
            string sound = await core.ExecuteScriptAsync("document.getElementById('sound').textContent + ' / audio signal ' + document.getElementById('view').dataset.audio");
            using (var shot = File.Create(Path.Combine(Program.Output,"pause.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            // Esc goes back one step: pause, map, back to pause, resume.
            var back = await core.ExecuteScriptAsync(@"(()=>{
                const el=id=>document.getElementById(id),esc=()=>window.dispatchEvent(new KeyboardEvent('keydown',{code:'Escape'}));
                const seen=()=>(el('pauseMenu').hidden?'':'pause')+(el('menu').hidden?'':'map')+(el('garage').hidden?'':'garage');
                el('openMap').click();const a=seen();esc();const b=seen();el('fromPause').click();const c=seen();esc();const d=seen();esc();const e=seen();
                el('pause').click();el('openMap').click();
                return [a,b,c,d,e].join(',');
            })()");
            if(back!="\"map,pause,garage,pause,\"") throw new Exception("Back navigation failed "+back);
            await core.ExecuteScriptAsync("document.getElementById('places').children[3].click()");
            ClientSize = new Size(1152,648);
            await Task.Delay(420);
            using (var shot = File.Create(Path.Combine(Program.Output,"menu.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            // Include the Médina and Agdal in the street previews.
            for (int i=0; i<8; i++) {
                await core.ExecuteScriptAsync("document.getElementById('places').children["+i+"].click();document.getElementById('jump').click()");
                if(i==0)await core.ExecuteScriptAsync("document.querySelector('[aria-label=Jet]').click()");
                if(i!=0)await core.ExecuteScriptAsync("document.querySelector('[aria-label=Car]').click()");
                await Task.Delay(630);
                using (var next = File.Create(Path.Combine(Program.Output,"scene"+i+".png")))
                    await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,next);
                await core.ExecuteScriptAsync("document.getElementById('pause').click()");
            }
            for(int n=0;n<12;n++) {
                await core.ExecuteScriptAsync("document.getElementById('fromPause').click();document.getElementById('lineup').children["+n+"].click()");
                await Task.Delay(360);
                using(var shot=File.Create(Path.Combine(Program.Output,"garage"+n+".png")))
                    await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
                await core.ExecuteScriptAsync("document.getElementById('choose').click()");
                await Task.Delay(460);
                var active=await core.ExecuteScriptAsync("document.getElementById('stat').textContent");
                if(!active.Contains(new string[]{"VELOCE","AZUR","ATLAS","PETIT","POLICE","TOUBKAL","CHERGUI","KOI","RAPTOR","CONCORDE","F-35","MAGHREB"}[n])) throw new Exception("Vehicle selection failed "+n+" "+active);
                if(n>=9){
                    using(var shot=File.Create(Path.Combine(Program.Output,"aircraft"+n+".png")))
                        await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
                }
                await core.ExecuteScriptAsync("document.getElementById('pause').click()");
            }
            // Loading screen, rain, and a photo saved from photo mode.
            await core.ExecuteScriptAsync("document.getElementById('loading').hidden=false");
            await Task.Delay(700);
            using(var shot=File.Create(Path.Combine(Program.Output,"loading.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("document.getElementById('loading').hidden=true;document.getElementById('fromPause').click();document.getElementById('lineup').children[0].click();document.getElementById('choose').click()");
            await Task.Delay(460);
            await core.ExecuteScriptAsync("document.getElementById('pause').click();document.getElementById('openMap').click();document.getElementById('places').children[0].click();document.getElementById('jump').click()");
            await core.ExecuteScriptAsync("key('KeyK');key('KeyW')");
            await HoldFor(2200);
            string streetFps = await core.ExecuteScriptAsync("document.getElementById('performance').textContent");
            await core.ExecuteScriptAsync("key('KeyW','keyup')");
            using(var shot=File.Create(Path.Combine(Program.Output,"rain.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            var photo=Path.Combine(Program.Output,"photo.png");
            if(File.Exists(photo))File.Delete(photo);
            await core.ExecuteScriptAsync("key('KeyK');key('KeyK');key('KeyO');key('KeyO','keyup')");
            await Task.Delay(500);
            using(var shot=File.Create(Path.Combine(Program.Output,"photo-mode.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('Enter');key('Enter','keyup')");
            for(int n=0;n<40&&!File.Exists(photo);n++)await Task.Delay(100);
            if(!File.Exists(photo)) throw new Exception("Photo was not saved");
            await core.ExecuteScriptAsync("key('Escape');key('Escape','keyup')");
            File.WriteAllLines(Path.Combine(Program.Output,"test.txt"),new string[]{speed,bike,jet,fps,drift,combo,driftFps,sound,route,high,low,descent.ToString(),"Brake speed "+stopped,"Roll angle "+roll,"Airbrake "+energy,"Street in rain "+streetFps});
            if(Int32.Parse(stopped)>1 || Int32.Parse(roll)<84) throw new Exception("Service brake or aerobatic roll failed");
            if(route.IndexOf("Road route")==route.LastIndexOf("Road route")||!route.Contains("true")||state.Contains("\"cars\":0")||state.Contains("\"walkers\":0")||Int32.Parse(low)>=Int32.Parse(high)||descent>=0) throw new Exception("Route or flight input failed");
            if (!drift.Contains("DRIFT")||!combo.Contains("×2")||!sound.Contains("Muted")) throw new Exception("Drifting or effects test failed");
            if (Int32.Parse(speed)<1 || !bike.Contains("KOI") || !jet.Contains("RAPTOR")) throw new Exception("Vehicle test failed");
        } catch(Exception ex) { Program.Error(ex); }
        finally { Close(); }
    }
}
