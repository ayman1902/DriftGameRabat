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
    public static readonly string Data = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "DriftRabatV3");
    public static bool Testing;
    public static string Output = Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"output","v33-test");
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
    // The desktop build is x64. Only forward explicit transport requests
    // to the same Windows player that handles keyboard media buttons.
    [StructLayout(LayoutKind.Explicit, Size=40)]
    private struct MediaInput {
        [FieldOffset(0)] public uint type;
        [FieldOffset(8)] public ushort key;
        [FieldOffset(12)] public uint flags;
    }
    [DllImport("user32.dll", SetLastError=true)]
    private static extern uint SendInput(uint n, MediaInput[] inputs, int size);
    private void MusicCommand(string command) {
        ushort key;
        switch(command) {
            case "music:open":
                if (Program.Testing) return;
                try {
                    System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("spotify:") { UseShellExecute=true });
                } catch (System.ComponentModel.Win32Exception) {
                    try {
                        System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo("https://open.spotify.com/") { UseShellExecute=true });
                    } catch (System.ComponentModel.Win32Exception) { view.CoreWebView2.PostWebMessageAsString("music:error"); }
                }
                return;
            case "music:next": key=0xB0; break;
            case "music:prev": key=0xB1; break;
            case "music:toggle": key=0xB3; break;
            default: return;
        }
        if (Program.Testing) {
            view.CoreWebView2.PostWebMessageAsString("test:"+command);
            return;
        }
        var events=new MediaInput[]{new MediaInput{type=1,key=key,flags=1},new MediaInput{type=1,key=key,flags=3}};
        if(SendInput(2,events,40)!=2)view.CoreWebView2.PostWebMessageAsString("music:error");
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
                if(!a.Source.StartsWith(origin,StringComparison.Ordinal))return;
                string message = a.TryGetWebMessageAsString();
                if(message!=null && message.StartsWith("music:"))MusicCommand(message);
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
        // A background WebView can throttle frames. Detect an actual stall
        // separately from slow progress, keeping a hard limit on both.
        int last = first, idle = 0;
        for(int n=0;n<600 && idle<240;n++){
            await Task.Delay(65);
            int current = Int32.Parse(await core.ExecuteScriptAsync(time));
            if(current-first>=milliseconds) return;
            idle = current==last ? idle+1 : 0;
            last = current;
        }
        string state = await core.ExecuteScriptAsync("(window.smokeError||'')+' '+document.getElementById('stat').textContent+' | paused menu '+!document.getElementById('menu').hidden+' | time '+document.getElementById('view').dataset.time");
        throw new Exception("Simulation advanced "+(last-first)+" of "+milliseconds+" ms: "+state);
    }

    private async void CheckGame() {
        var core = view.CoreWebView2;
        try {
            if(File.Exists(Path.Combine(Program.Output,"failure.txt")))File.Delete(Path.Combine(Program.Output,"failure.txt"));
            File.Delete(Path.Combine(Program.Output,"test.txt"));
            await Task.Delay(3000);
            var title=await core.ExecuteScriptAsync("!document.querySelector('#home').hidden && document.querySelector('#hud').hidden && !document.querySelector('#view').dataset.time");
            if(title!="true") throw new Exception("Expected a stationary title screen");
            await Task.Delay(900); // the loading screen fades out
            using(var shot=File.Create(Path.Combine(Program.Output,"title.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("document.getElementById('home').style.visibility='hidden'");
            await Task.Delay(250);
            using(var shot=File.Create(Path.Combine(Program.Output,"corniche.jpg")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Jpeg,shot);
            await core.ExecuteScriptAsync("document.getElementById('home').style.visibility='';document.getElementById('prefs').click();document.getElementById('prefTabs').children[1].click();document.getElementById('layout').click()");
            await Task.Delay(220);
            using(var shot=File.Create(Path.Combine(Program.Output,"controls.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            if(await core.ExecuteScriptAsync("document.getElementById('layout').textContent.includes('QWERTY')")!="true") throw new Exception("Keyboard layout failed");
            await core.ExecuteScriptAsync("document.getElementById('layout').click();document.getElementById('config').close()");
            await Task.Delay(200);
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
            await core.ExecuteScriptAsync("key('KeyS','keyup');key('KeyW','keyup');key('KeyC');key('Digit2');key('Digit2','keyup')");
            if(await core.ExecuteScriptAsync("!!document.getElementById('rides')||!!document.querySelector('[data-road=trip]')||document.getElementById('stat').textContent.includes('KOI')")!="false") throw new Exception("Retired content active");
            await core.ExecuteScriptAsync("key('Digit3')");
            await HoldFor(130);
            if(!(await core.ExecuteScriptAsync("document.getElementById('stat').textContent")).Contains("RAPTOR")) throw new Exception("Browsing changed the remembered jet");
            var startAltitude = await core.ExecuteScriptAsync("Number(document.getElementById('view').dataset.altitude)");
            await core.ExecuteScriptAsync("key('KeyA');key('ArrowDown')");
            await HoldFor(350);
            await core.ExecuteScriptAsync("key('KeyA','keyup')");
            await HoldFor(1200);
            string high=await core.ExecuteScriptAsync("Number(document.getElementById('view').dataset.altitude)");
            int bank=Int32.Parse(await core.ExecuteScriptAsync("Math.round(Number(document.getElementById('view').dataset.roll)*57.3)"));
            if(bank<35 || Int32.Parse(high)<Int32.Parse(startAltitude)+15) throw new Exception("Simultaneous bank and climb failed");
            await core.ExecuteScriptAsync("key('KeyA','keyup');key('ArrowDown','keyup');key('KeyX')");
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
            await core.ExecuteScriptAsync("key('KeyR');key('ControlLeft');key('ArrowDown')");
            await HoldFor(830);
            if(await core.ExecuteScriptAsync("Number(document.getElementById('view').dataset.alpha)>.5 && !document.getElementById('airReadout').hidden")!="true") throw new Exception("High-angle pitch break failed");
            using(var shot=File.Create(Path.Combine(Program.Output,"vector.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('ControlLeft','keyup');key('ArrowDown','keyup');key('KeyR');key('KeyA')");
            await HoldFor(1080);
            var roll = await core.ExecuteScriptAsync("Math.round(Math.abs(Number(document.getElementById('view').dataset.roll))*57.3)");
            using(var shot=File.Create(Path.Combine(Program.Output,"acro.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyA','keyup');key('KeyZ');key('KeyH')");
            await HoldFor(680);
            var energy = await core.ExecuteScriptAsync("document.getElementById('energy').hidden ? '' : document.getElementById('energy').textContent");
            if(!energy.Contains("ENERGY -") || !(await core.ExecuteScriptAsync("document.getElementById('flightState').textContent")).Contains("AIR BRAKE"))
                throw new Exception("Fighter airbrake or energy display failed: "+energy);
            await core.ExecuteScriptAsync("key('KeyH','keyup');key('KeyZ','keyup');key('KeyJ')");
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
            await HoldFor(1300);
            // Release the wheel while capturing so PNG encoding cannot extend full lock.
            await core.ExecuteScriptAsync("key('KeyA','keyup')");
            string drift = await core.ExecuteScriptAsync("document.getElementById('trip').textContent");
            using (var shot = File.Create(Path.Combine(Program.Output,"drift.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            // Initiate the opposite slide with the handbrake, as in the player guide.
            await core.ExecuteScriptAsync("key('KeyD')");
            await HoldFor(540);
            await core.ExecuteScriptAsync("key('Space')");
            await HoldFor(270);
            await core.ExecuteScriptAsync("key('Space','keyup')");
            await HoldFor(740);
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
                if(i==0)await core.ExecuteScriptAsync("key('Digit3')");
                if(i!=0)await core.ExecuteScriptAsync("key('Digit1')");
                await Task.Delay(630);
                using (var next = File.Create(Path.Combine(Program.Output,"scene"+i+".png")))
                    await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,next);
                await core.ExecuteScriptAsync("document.getElementById('pause').click()");
            }
            foreach(int n in new int[]{0,1,2,3,4,5,6,8,10,12,13,15,16,17,32,33,34,40}) {
                await core.ExecuteScriptAsync("document.getElementById('fromPause').click();document.getElementById('lineup').children["+n+"].click()");
                await Task.Delay(360);
                using(var shot=File.Create(Path.Combine(Program.Output,"garage"+n+".png")))
                    await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
                await core.ExecuteScriptAsync("document.getElementById('choose').click()");
                await Task.Delay(460);
                var active=await core.ExecuteScriptAsync("document.getElementById('stat').textContent");
                if(await core.ExecuteScriptAsync("document.getElementById('garage').hidden && document.getElementById('lineup').children["+n+"].classList.contains('chosen') && !!document.getElementById('stat').textContent")!="true") throw new Exception("Vehicle selection failed "+n+" "+active);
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
            await core.ExecuteScriptAsync("key('Tab');key('Tab','keyup')");
            await HoldFor(1100);
            await core.ExecuteScriptAsync("key('Digit5')");
            await HoldFor(950);
            await core.ExecuteScriptAsync("key('KeyE');key('Space')");
            await HoldFor(420);
            await core.ExecuteScriptAsync("key('KeyE','keyup');key('Space','keyup')");
            if(await core.ExecuteScriptAsync("document.getElementById('duel').textContent.includes('RELOAD')")!="true") throw new Exception("Dogfight missile failed");
            using(var shot=File.Create(Path.Combine(Program.Output,"dogfight.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyE','keyup');key('Space','keyup');key('Digit5')");
            if(await core.ExecuteScriptAsync("document.getElementById('flight').hidden")!="false") throw new Exception("Quick switch failed");
            await core.ExecuteScriptAsync("key('Tab');key('Tab','keyup')");
            await HoldFor(1000);
            await core.ExecuteScriptAsync("key('KeyU');key('KeyC');key('KeyS')");
            await Task.Delay(500);
            using(var shot=File.Create(Path.Combine(Program.Output,"replay.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            if(await core.ExecuteScriptAsync("document.getElementById('replayTime').textContent.includes('Roadside')")!="true") throw new Exception("Replay failed");
            await core.ExecuteScriptAsync("key('KeyU')");
            await HoldFor(400);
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
            await core.ExecuteScriptAsync("key('Digit6');document.querySelector('[data-source=\"-1\"]').click();document.querySelector('[data-media=toggle]').click()");
            await Task.Delay(350);
            if(await core.ExecuteScriptAsync("document.getElementById('playerTransport').dataset.test==='passed'")!="true") throw new Exception("Windows transport test failed");
            await core.ExecuteScriptAsync("delete document.getElementById('playerTransport').dataset.test;key('Digit8');key('Digit8','keyup')");
            await Task.Delay(350);
            if(await core.ExecuteScriptAsync("document.getElementById('playerTransport').dataset.test==='passed'")!="true") throw new Exception("Music menu shortcut failed");
            using(var shot=File.Create(Path.Combine(Program.Output,"music.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("document.getElementById('sources').firstElementChild.click();document.getElementById('musicBox').close()");
            await HoldFor(300);
            await core.ExecuteScriptAsync("key('Digit4')");
            await HoldFor(450);
            if(await core.ExecuteScriptAsync("document.getElementById('nightRun').textContent.includes('MIDNIGHT')")!="true") throw new Exception("Midnight challenge failed");
            await core.ExecuteScriptAsync("key('Tab')");
            await Task.Delay(550);
            if(await core.ExecuteScriptAsync("document.getElementById('wheel').hidden")!="false") throw new Exception("Switch wheel missing");
            using(var shot=File.Create(Path.Combine(Program.Output,"wheel.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('Escape');key('Tab','keyup');key('KeyG');document.querySelectorAll('#mods button').forEach(b=>b.click())");
            await Task.Delay(350);
            using(var shot=File.Create(Path.Combine(Program.Output,"tuning.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("document.getElementById('choose').click();key('Digit2')");
            await HoldFor(550);
            if(await core.ExecuteScriptAsync("document.getElementById('sortie').hidden")!="false") throw new Exception("course unavailable");
            using(var shot=File.Create(Path.Combine(Program.Output,"course.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyC');key('KeyC');key('Digit0')");
            await HoldFor(550);
            if(await core.ExecuteScriptAsync("document.getElementById('pit').hidden")!="false") throw new Exception("instruments unavailable");
            using(var shot=File.Create(Path.Combine(Program.Output,"instruments.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('KeyC')");
            await HoldFor(550);
            if(await core.ExecuteScriptAsync("document.getElementById('sortie').hidden")!="false") throw new Exception("flyby unavailable");
            using(var shot=File.Create(Path.Combine(Program.Output,"flyby.png")))
                await core.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,shot);
            await core.ExecuteScriptAsync("key('Digit2')");
            await HoldFor(400);
            if(await core.ExecuteScriptAsync("document.getElementById('sortie').textContent.includes('SPRINT')")!="true") throw new Exception("Sprint unavailable");
            await core.ExecuteScriptAsync("key('Digit2')");
            await HoldFor(400);
            if(await core.ExecuteScriptAsync("document.getElementById('sortie').textContent.includes('ENGINE FAILURE')")!="true") throw new Exception("Approach unavailable");
            if(await core.ExecuteScriptAsync("window.smokeError||''")!="\"\"") throw new Exception(await core.ExecuteScriptAsync("window.smokeError"));
            File.WriteAllLines(Path.Combine(Program.Output,"test.txt"),new string[]{speed,jet,fps,drift,combo,driftFps,sound,route,high,low,descent.ToString(),"Brake speed "+stopped,"Roll angle "+roll,"Airbrake "+energy,"Street in rain "+streetFps});
            if(Int32.Parse(stopped)>1 || Int32.Parse(roll)<84) throw new Exception("Service brake or aerobatic roll failed");
            if(route.IndexOf("Road route")==route.LastIndexOf("Road route")||!route.Contains("true")||state.Contains("\"cars\":0")||state.Contains("\"walkers\":0")||Int32.Parse(low)>=Int32.Parse(high)||descent>=0) throw new Exception("Route or flight input failed");
            if (!drift.Contains("DRIFT")||!combo.Contains("×2")||!sound.Contains("Muted")) throw new Exception("Drifting or effects test failed");
            if (Int32.Parse(speed)<1 || !jet.Contains("RAPTOR")) throw new Exception("Vehicle test failed");
        } catch(Exception ex) { Program.Error(ex); }
        finally { Close(); }
    }
}
