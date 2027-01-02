//! Shared on-disk project contract. No filesystem access, database or GUI.
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::BTreeMap;
pub const VERSION: &str = "2.0";
pub const MANIFEST_FILE: &str = "project.json";
pub const LINK_SCHEME: &str = "airbase";
pub const PUBLISH_PATH: &str = "/publish";

#[derive(Debug, Serialize, Deserialize, Clone, PartialEq)]
#[serde(deny_unknown_fields)]
pub struct Module {
    pub id: String,
    pub provider: String,
    pub path: String,
    #[serde(default)]
    pub depends_on: Vec<String>,
}
#[derive(Debug, Serialize, Deserialize, Clone)]
#[serde(deny_unknown_fields)]
pub struct Part {
    pub module: String,
    pub mpn: String,
    pub qty: u32,
    #[serde(default)]
    pub spare: u32,
    #[serde(default)]
    pub supplier: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub unit: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub reference: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub original_supplier: String,
    #[serde(default, skip_serializing_if = "String::is_empty")]
    pub purchase_url: String,
}
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct Manifest {
    pub id: String,
    pub title: String,
    pub slug: String,
    #[serde(default)]
    pub primary_mcu: String,
    #[serde(default)]
    pub modules: Vec<Module>,
    #[serde(default)]
    pub parts: Vec<Part>,
    #[serde(default)]
    pub reviewed: BTreeMap<String, String>,
    #[serde(flatten)]
    pub extra: BTreeMap<String, Value>,
}

/// Update the metadata understood by the legacy editor without downgrading
/// the file or discarding graph, review, BOM or future extension fields.
pub fn merge_metadata<T: Serialize>(mut stored: Value, patch: &T) -> std::io::Result<Value> {
    use std::io::{Error, ErrorKind};
    let bad = || Error::new(ErrorKind::InvalidData, "expected a project object");
    let target = stored.as_object_mut().ok_or_else(bad)?;
    let fields = serde_json::to_value(patch)?;
    for (k, v) in fields.as_object().ok_or_else(bad)? {
        if k != "schema_version" || !target.contains_key(k) {
            target.insert(k.clone(), v.clone());
        }
    }
    Ok(stored)
}
pub mod design;
