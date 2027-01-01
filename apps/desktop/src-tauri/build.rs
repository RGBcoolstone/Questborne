use std::{fs, path::PathBuf};

fn main() {
    let manifest_dir = PathBuf::from(std::env::var("CARGO_MANIFEST_DIR").expect("CARGO_MANIFEST_DIR"));
    let icon_dir = manifest_dir.join("icons");
    fs::create_dir_all(&icon_dir).expect("create Tauri icon directory");
    let encoded = fs::read_to_string(icon_dir.join("icon.png.base64")).expect("read embedded icon source");
    let bytes = base64::decode(encoded.trim()).expect("decode embedded icon source");
    fs::write(icon_dir.join("icon.png"), bytes).expect("write Tauri runtime icon");
    tauri_build::build()
}
