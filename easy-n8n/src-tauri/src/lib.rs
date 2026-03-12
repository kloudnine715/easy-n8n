use std::sync::Mutex;
use tauri::Manager;

#[cfg(target_os = "windows")]
use std::os::windows::process::CommandExt;

struct ServerProcess(Mutex<Option<std::process::Child>>);

#[cfg(target_os = "windows")]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .setup(|app| {
            let resource_dir = app
                .path()
                .resource_dir()
                .expect("failed to resolve resource dir");

            let server_exe = resource_dir.join("server.exe");

            let log_dir = app
                .path()
                .app_log_dir()
                .expect("failed to resolve log dir");
            let _ = std::fs::create_dir_all(&log_dir);
            let log_file = std::fs::File::create(log_dir.join("server.log"))
                .expect("failed to create server log");
            let log_err = log_file.try_clone().expect("failed to clone log handle");

            let mut cmd = std::process::Command::new(&server_exe);
            cmd.current_dir(&resource_dir)
                .stdout(log_file)
                .stderr(log_err);

            #[cfg(target_os = "windows")]
            cmd.creation_flags(CREATE_NO_WINDOW);

            let child = cmd.spawn().expect("failed to start server");

            app.manage(ServerProcess(Mutex::new(Some(child))));
            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building tauri application");

    app.run(|app_handle, event| {
        if let tauri::RunEvent::Exit = event {
            if let Some(state) = app_handle.try_state::<ServerProcess>() {
                if let Ok(mut guard) = state.0.lock() {
                    if let Some(ref mut child) = *guard {
                        let pid = child.id();
                        let _ = std::process::Command::new("taskkill")
                            .args(["/F", "/T", "/PID", &pid.to_string()])
                            .stdout(std::process::Stdio::null())
                            .stderr(std::process::Stdio::null())
                            .status();
                        let _ = child.wait();
                    }
                }
            }
        }
    });
}
