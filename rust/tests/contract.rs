use air_sdk::{merge_metadata, Manifest, VERSION};
use serde_json::{json, Value};

#[test]
fn legacy_save_preserves_desktop_fields() {
    let mut input: Value =
        serde_json::from_str(include_str!("../../schemas/robot.example.json")).unwrap();
    input["future"] = json!({"enabled":true});
    input["reviewed"] = json!({"board":"a".repeat(64)});
    let next = merge_metadata(
        input.clone(),
        &json!({"schema_version":"1.0","title":"Robot v2"}),
    )
    .unwrap();
    let desktop: Manifest = serde_json::from_value(next.clone()).unwrap();
    assert_eq!(desktop.title, "Robot v2");
    assert_eq!(next["schema_version"], VERSION);
    for field in ["id", "parts", "modules", "future", "reviewed", "visibility"] {
        assert_eq!(next[field], input[field]);
    }
    assert_eq!(desktop.modules[1].depends_on, ["board"]);
    assert!(merge_metadata(json!([]), &json!({})).is_err());
}
