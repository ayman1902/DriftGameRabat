// Rabat Rush Setup: puts the game in the user's own programs folder, with a
// desktop and Start menu shortcut and an entry in Windows' installed apps.
// No administrator rights are needed. The same file uninstalls it.
using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using Microsoft.Win32;

internal static class Setup {
    private const string Name = "Rabat Rush";
    private static bool quiet;
    // --root=<folder> keeps everything inside one folder, to test the installer.
    private static string root;

    private static string Folder { get { return root != null ? Path.Combine(root, "app") :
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
            if (uninstall) Remove(); else Install();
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

    private static void Install() {
        var version = Assembly.GetExecutingAssembly().GetName().Version.ToString(3);
        if (!Ask("Install Rabat Rush " + version + " for you, with a shortcut on the desktop?")) return;
        Directory.CreateDirectory(Folder);
        var game = Path.Combine(Folder, Name + ".exe");
        using (var from = Assembly.GetExecutingAssembly().GetManifestResourceStream("Game"))
        using (var to = File.Create(game)) from.CopyTo(to);
        var uninstaller = Path.Combine(Folder, "Uninstall.exe");
        File.Copy(Application.ExecutablePath, uninstaller, true);
        Shortcut(Desktop, game);
        Shortcut(Menu, game);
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
        if (!quiet && Ask("Rabat Rush is installed. Play now?")) Process.Start(game);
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
