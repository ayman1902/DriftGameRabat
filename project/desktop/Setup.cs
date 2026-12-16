// Rabat Rush Setup: puts the game in the user's own programs folder, with a
// desktop and Start menu shortcut and an entry in Windows' installed apps.
// No administrator rights are needed. The same file uninstalls it.
using System;
using System.Diagnostics;
using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Text;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

internal static class Setup {
    private const string Name = "Rabat Rush";
    private static bool quiet;
    // --root=<folder> keeps everything inside one folder, to test the installer.
    private static string root;
    private static string chosen;
    private static bool desktopShortcut = true, menuShortcut = true;

    private static string Folder { get {
        if (chosen != null) return chosen;
        return root != null ? Path.Combine(root, "app") :
            Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs", Name); } }
    private static string Desktop { get { return root != null ? Path.Combine(root, "desktop") :
        Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory); } }
    private static string Menu { get { return root != null ? Path.Combine(root, "menu") :
        Environment.GetFolderPath(Environment.SpecialFolder.Programs); } }
    private static string Key { get { return @"Software\Microsoft\Windows\CurrentVersion\Uninstall\RabatRush" + (root != null ? "Test" : ""); } }

    [STAThread]
    private static int Main(string[] args) {
        var uninstall = false;
        foreach (var arg in args) {
            if (arg == "/quiet") quiet = true;
            else if (arg == "/uninstall") uninstall = true;
            else if (arg.StartsWith("/root=")) root = Path.GetFullPath(arg.Substring(6));
        }
        Application.EnableVisualStyles();
        try {
            if (root == null) {
                // An update goes where the game already is, and so does the uninstaller.
                if (uninstall) chosen = Path.GetDirectoryName(Application.ExecutablePath);
                else using (var key = Registry.CurrentUser.OpenSubKey(Key)) {
                    var at = key == null ? null : key.GetValue("InstallLocation") as string;
                    if (!string.IsNullOrEmpty(at) && Directory.Exists(at)) chosen = at;
                }
            }
            if (uninstall) Remove();
            else if (quiet) Install(delegate(int percent) { });
            else Application.Run(new Wizard());
            return 0;
        } catch (Exception error) {
            if (!quiet) MessageBox.Show(error.Message + "\n\nClose Rabat Rush if it is running, then try again.", Name,
                MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
    }

    private static bool Ask(string question) {
        return quiet || MessageBox.Show(question, Name, MessageBoxButtons.YesNo, MessageBoxIcon.Question) == DialogResult.Yes;
    }

    private static string Game { get { return Path.Combine(Folder, Name + ".exe"); } }
    private static string Release { get { return Assembly.GetExecutingAssembly().GetName().Version.ToString(3); } }

    private static void Install(Action<int> progress) {
        var version = Release;
        Directory.CreateDirectory(Folder);
        var game = Game;
        using (var from = Assembly.GetExecutingAssembly().GetManifestResourceStream("Game"))
        using (var to = File.Create(game)) {
            var buffer = new byte[65536];
            long done = 0, total = Math.Max(1, from.Length);
            int read;
            while ((read = from.Read(buffer, 0, buffer.Length)) > 0) {
                to.Write(buffer, 0, read);
                done += read;
                progress((int)(done * 90 / total));
            }
        }
        var uninstaller = Path.Combine(Folder, "Uninstall.exe");
        File.Copy(Application.ExecutablePath, uninstaller, true);
        progress(94);
        if (desktopShortcut) Shortcut(Desktop, game);
        if (menuShortcut) Shortcut(Menu, game);
        progress(97);
        using (var key = Registry.CurrentUser.CreateSubKey(Key)) {
            key.SetValue("DisplayName", Name);
            key.SetValue("DisplayVersion", version);
            key.SetValue("Publisher", "Ayman Belhaj");
            key.SetValue("DisplayIcon", game);
            key.SetValue("InstallLocation", Folder);
            key.SetValue("UninstallString", "\"" + uninstaller + "\" /uninstall" + (root != null ? " \"/root=" + root + "\"" : ""));
            key.SetValue("EstimatedSize", (int)(new FileInfo(game).Length / 1024), RegistryValueKind.DWord);
            key.SetValue("NoModify", 1, RegistryValueKind.DWord);
            key.SetValue("NoRepair", 1, RegistryValueKind.DWord);
        }
        progress(100);
    }

    // The window: artwork on the left, then three pages on the right:
    // choose the folder, watch it install, play.
    private sealed class Wizard : Form {
        private static readonly Color Ink = Color.FromArgb(15, 18, 34), Coral = Color.FromArgb(255, 100, 68),
            Soft = Color.FromArgb(158, 166, 190);
        private readonly Panel choose = new Panel(), working = new Panel(), ready = new Panel();
        private readonly TextBox path = new TextBox();
        private readonly Panel fill = new Panel();
        private readonly Label percent = new Label();
        private bool busy;

        public Wizard() {
            Text = Setup.Name + " Setup";
            ClientSize = new Size(780, 470);
            FormBorderStyle = FormBorderStyle.FixedSingle;
            MaximizeBox = false;
            StartPosition = FormStartPosition.CenterScreen;
            BackColor = Ink;
            ForeColor = Color.White;
            Font = new Font("Segoe UI", 10f);
            AutoScaleMode = AutoScaleMode.None;
            try { Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath); } catch (Exception) { }
            var art = new Panel { Bounds = new Rectangle(0, 0, 310, 470) };
            art.Paint += Paint_;
            Controls.Add(art);
            foreach (var page in new[] { choose, working, ready }) {
                page.Bounds = new Rectangle(310, 0, 470, 470);
                page.Visible = page == choose;
                Controls.Add(page);
            }
            Text_(choose, "Install Rabat Rush", 22f, FontStyle.Bold, Color.White, 42, 54, 50);
            Text_(choose, "Drive, drift, fly and sail around Rabat.  Version " + Release, 10f, FontStyle.Regular, Soft, 45, 110, 26);
            Text_(choose, "INSTALL TO", 8.5f, FontStyle.Bold, Soft, 45, 178, 20);
            path.Bounds = new Rectangle(46, 202, 290, 28);
            path.BorderStyle = BorderStyle.FixedSingle;
            path.BackColor = Color.FromArgb(28, 33, 57);
            path.ForeColor = Color.White;
            path.Text = Folder;
            choose.Controls.Add(path);
            var browse = Button_(choose, "Browse", 344, 199, 82, 31, false);
            browse.Click += delegate {
                using (var picker = new FolderBrowserDialog()) {
                    picker.Description = "Choose where to install Rabat Rush";
                    if (picker.ShowDialog(this) != DialogResult.OK) return;
                    var at = picker.SelectedPath;
                    path.Text = string.Equals(Path.GetFileName(at.TrimEnd('\\')), Setup.Name, StringComparison.OrdinalIgnoreCase) ? at : Path.Combine(at, Setup.Name);
                }
            };
            var desk = Check_("Put a shortcut on my desktop", 258);
            var menu = Check_("Add it to the Start menu", 290);
            Text_(choose, "No administrator rights needed. Works offline.\nYou can remove it any time from Windows Settings.", 9f, FontStyle.Regular, Soft, 45, 332, 44);
            var go = Button_(choose, "Install", 276, 398, 150, 42, true);
            go.Click += delegate {
                try {
                    var at = path.Text.Trim();
                    if (at.Length == 0 || !Path.IsPathRooted(at)) throw new ArgumentException();
                    chosen = Path.GetFullPath(at);
                } catch (Exception) {
                    MessageBox.Show(this, "Choose a folder on this computer, for example C:\\Games\\Rabat Rush.", Setup.Name);
                    return;
                }
                desktopShortcut = desk.Checked;
                menuShortcut = menu.Checked;
                Run();
            };
            AcceptButton = go;

            Text_(working, "Installing...", 22f, FontStyle.Bold, Color.White, 42, 130, 50);
            Text_(working, "This only takes a moment.", 10f, FontStyle.Regular, Soft, 45, 186, 26);
            var track = new Panel { Bounds = new Rectangle(46, 240, 380, 10), BackColor = Color.FromArgb(36, 42, 70) };
            fill.Bounds = new Rectangle(0, 0, 0, 10);
            fill.BackColor = Coral;
            track.Controls.Add(fill);
            working.Controls.Add(track);
            percent.Bounds = new Rectangle(45, 260, 200, 26);
            percent.ForeColor = Soft;
            percent.Text = "0 %";
            working.Controls.Add(percent);

            Text_(ready, "You are ready", 22f, FontStyle.Bold, Color.White, 42, 130, 50);
            Text_(ready, "Rabat Rush " + Release + " is installed. Have a good drive.", 10f, FontStyle.Regular, Soft, 45, 186, 26);
            var play = Button_(ready, "Play now", 46, 250, 200, 48, true);
            play.Click += delegate { Process.Start(Game); Close(); };
            var finish = Button_(ready, "Finish", 260, 250, 130, 48, false);
            finish.Click += delegate { Close(); };

            FormClosing += delegate(object sender, FormClosingEventArgs e) { if (busy) e.Cancel = true; };
        }

        private void Run() {
            busy = true;
            choose.Visible = false;
            working.Visible = true;
            var worker = new System.ComponentModel.BackgroundWorker { WorkerReportsProgress = true };
            worker.DoWork += delegate {
                var last = -1;
                Install(delegate(int value) { if (value != last) { last = value; worker.ReportProgress(value); } });
            };
            worker.ProgressChanged += delegate(object sender, System.ComponentModel.ProgressChangedEventArgs e) {
                fill.Width = 380 * e.ProgressPercentage / 100;
                percent.Text = e.ProgressPercentage + " %";
            };
            worker.RunWorkerCompleted += delegate(object sender, System.ComponentModel.RunWorkerCompletedEventArgs e) {
                busy = false;
                working.Visible = false;
                if (e.Error != null) {
                    choose.Visible = true;
                    MessageBox.Show(this, e.Error.Message + "\n\nClose Rabat Rush if it is running, or choose another folder, then try again.", Setup.Name,
                        MessageBoxButtons.OK, MessageBoxIcon.Error);
                } else ready.Visible = true;
            };
            worker.RunWorkerAsync();
        }

        private static void Text_(Panel page, string text, float size, FontStyle style, Color color, int x, int y, int height) {
            page.Controls.Add(new Label { Text = text, Font = new Font("Segoe UI", size, style), ForeColor = color,
                Bounds = new Rectangle(x, y, 420, height), UseMnemonic = false });
        }

        private CheckBox Check_(string text, int y) {
            var box = new CheckBox { Text = text, Checked = true, Bounds = new Rectangle(47, y, 380, 28) };
            choose.Controls.Add(box);
            return box;
        }

        private static Button Button_(Panel page, string text, int x, int y, int w, int h, bool main) {
            var button = new Button { Text = text, Bounds = new Rectangle(x, y, w, h), FlatStyle = FlatStyle.Flat,
                BackColor = main ? Coral : Color.FromArgb(36, 42, 70), ForeColor = Color.White, Cursor = Cursors.Hand,
                Font = new Font("Segoe UI", main ? 11f : 9.5f, main ? FontStyle.Bold : FontStyle.Regular) };
            button.FlatAppearance.BorderSize = 0;
            page.Controls.Add(button);
            return button;
        }

        // The logo over a sunset, with Hassan Tower and the city in silhouette.
        private void Paint_(object sender, PaintEventArgs e) {
            var g = e.Graphics;
            g.SmoothingMode = SmoothingMode.AntiAlias;
            g.TextRenderingHint = TextRenderingHint.AntiAlias;
            var area = new Rectangle(0, 0, 310, 470);
            using (var sky = new LinearGradientBrush(area, Color.FromArgb(58, 34, 98), Color.FromArgb(255, 146, 88), 90f)) g.FillRectangle(sky, area);
            using (var glow = new SolidBrush(Color.FromArgb(55, 255, 210, 140))) g.FillEllipse(glow, 40, 205, 230, 230);
            using (var sun = new SolidBrush(Color.FromArgb(255, 222, 150))) g.FillEllipse(sun, 85, 250, 140, 140);
            using (var sea = new LinearGradientBrush(new Rectangle(0, 368, 310, 102), Color.FromArgb(150, 74, 110), Color.FromArgb(32, 20, 56), 90f)) g.FillRectangle(sea, 0, 369, 310, 101);
            using (var shine = new Pen(Color.FromArgb(120, 255, 214, 160), 3f))
                for (int i = 0; i < 6; i++) g.DrawLine(shine, 110 + i * 7, 386 + i * 13, 200 - i * 7, 386 + i * 13);
            using (var city = new SolidBrush(Color.FromArgb(28, 17, 48))) {
                int[] blocks = { 0, 40, 26, 30, 56, 34, 90, 22, 26, 116, 48, 30, 208, 38, 28, 236, 60, 32, 268, 30, 42 };
                for (int i = 0; i < blocks.Length; i += 3) g.FillRectangle(city, blocks[i], 370 - blocks[i + 1], blocks[i + 2], blocks[i + 1]);
                g.FillRectangle(city, 152, 222, 52, 148);
                for (int i = 0; i < 4; i++) g.FillRectangle(city, 152 + i * 14, 214, 10, 9);
            }
            using (var window = new SolidBrush(Color.FromArgb(255, 170, 105)))
                for (int i = 0; i < 4; i++) g.FillRectangle(window, 172, 246 + i * 30, 12, 17);
            using (var big = new Font("Arial", 40f, FontStyle.Bold | FontStyle.Italic, GraphicsUnit.Pixel))
            using (var white = new SolidBrush(Color.White))
            using (var coral = new SolidBrush(Coral)) {
                g.DrawString("RABAT", big, white, 26, 52);
                g.DrawString("RUSH", big, coral, 26, 96);
            }
            using (var small = new Font("Arial", 12f, FontStyle.Bold, GraphicsUnit.Pixel))
            using (var soft = new SolidBrush(Color.FromArgb(210, 255, 236, 220))) g.DrawString("ROADS  -  SKY  -  SEA", small, soft, 30, 150);
        }
    }

    private static void Shortcut(string folder, string target) {
        Directory.CreateDirectory(folder);
        var shellType = Type.GetTypeFromProgID("WScript.Shell");
        var shell = Activator.CreateInstance(shellType);
        var link = shellType.InvokeMember("CreateShortcut", BindingFlags.InvokeMethod, null, shell,
            new object[] { Path.Combine(folder, Name + ".lnk") });
        var linkType = link.GetType();
        linkType.InvokeMember("TargetPath", BindingFlags.SetProperty, null, link, new object[] { target });
        linkType.InvokeMember("WorkingDirectory", BindingFlags.SetProperty, null, link, new object[] { Path.GetDirectoryName(target) });
        linkType.InvokeMember("Description", BindingFlags.SetProperty, null, link, new object[] { "Drive and fly over Rabat" });
        linkType.InvokeMember("Save", BindingFlags.InvokeMethod, null, link, null);
    }

    private static void Remove() {
        if (!Ask("Remove Rabat Rush from this computer? Your saved settings are kept.")) return;
        // Deleting the game first fails safely if it is still running.
        File.Delete(Path.Combine(Folder, Name + ".exe"));
        foreach (var place in new[] { Desktop, Menu }) File.Delete(Path.Combine(place, Name + ".lnk"));
        Registry.CurrentUser.DeleteSubKey(Key, false);
        if (!quiet) MessageBox.Show("Rabat Rush was removed.", Name);
        // This program cannot delete itself while it runs: let the shell do it
        // a moment later. Only its own two files and the empty folder go.
        var self = Path.Combine(Folder, "Uninstall.exe");
        Process.Start(new ProcessStartInfo("cmd.exe",
            "/c ping -n 3 127.0.0.1 >nul & del /q \"" + self + "\" & rmdir \"" + Folder + "\"") {
            CreateNoWindow = true, UseShellExecute = false, WorkingDirectory = Path.GetTempPath()
        });
    }
}
