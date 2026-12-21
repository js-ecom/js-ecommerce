use serde::{Deserialize, Serialize};
use tauri::Manager;

#[derive(Serialize, Deserialize, Debug)]
pub struct OfflinePosOrder {
    pub local_id: String,
    pub store_domain: String,
    pub payment_rail: String, // "UPI", "CARD", "CRYPTO", "CASH"
    pub total_amount: f64,
    pub currency: String,
    pub items_json: String,
}

#[derive(Serialize)]
pub struct SystemDiagnostics {
    pub os: String,
    pub arch: String,
    pub app_version: String,
}

#[tauri::command]
fn get_system_diagnostics(app: tauri::AppHandle) -> SystemDiagnostics {
    SystemDiagnostics {
        os: std::env::consts::OS.to_string(),
        arch: std::env::consts::ARCH.to_string(),
        app_version: app.package_info().version.to_string(),
    }
}

#[tauri::command]
fn format_thermal_receipt(order: OfflinePosOrder) -> Result<String, String> {
    // Generates ESC/POS compatible receipt text for USB/Network thermal printers
    let receipt = format!(
        "================================\n\
         STORE: {}\n\
         ORDER: {}\n\
         RAIL:  {}\n\
         TOTAL: {:.2} {}\n\
         ================================\n\
         Thank you for shopping with us!\n\n\n",
        order.store_domain, order.local_id, order.payment_rail, order.total_amount, order.currency
    );
    Ok(receipt)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_store::Builder::default().build())
        .invoke_handler(tauri::generate_handler![
            get_system_diagnostics,
            format_thermal_receipt
        ])
        .run(tauri::generate_context!())
        .expect("error while running JSEcommerce Desktop");
}
