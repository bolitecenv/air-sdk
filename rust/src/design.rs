//! Producer-authored assembly intent. No filesystem access or implicit inference.
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};
pub const FILE: &str = "air-design.json";
pub const SCHEMA: &str = include_str!("../../schemas/design.schema.json");
pub const EXAMPLE: &str = include_str!("../../schemas/design.example.json");
pub type Vec3 = [f64; 3];
#[derive(Serialize, Deserialize, Debug)]
#[serde(deny_unknown_fields)]
pub struct Design {
    pub version: u32,
    pub boards: Vec<Board>,
    #[serde(default)]
    pub links: Vec<Link>,
    #[serde(default)]
    pub pending: Vec<String>,
    #[serde(default)]
    pub hashes: BTreeMap<String, String>,
}
#[derive(Serialize, Deserialize, Debug)]
#[serde(deny_unknown_fields)]
pub struct Board {
    pub id: String,
    pub name: String,
    pub files: BTreeMap<String, String>,
    pub pose: Option<Pose>,
    #[serde(default)]
    pub constraints: Vec<Constraint>,
}
#[derive(Serialize, Deserialize, Debug)]
#[serde(deny_unknown_fields)]
pub struct Pose {
    pub offset: Vec3,
    pub rotation: Vec3,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub occurrence: Option<String>,
}
#[derive(Serialize, Deserialize, Debug)]
#[serde(deny_unknown_fields, rename_all = "camelCase")]
pub struct Constraint {
    #[serde(rename = "ref")]
    pub reference: String,
    pub feature: String,
    pub target: String,
    pub axis: String,
    pub at: Vec3,
    pub tolerance: f64,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub width: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub height: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub z: Option<f64>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub center_offset: Option<f64>,
}
#[derive(Serialize, Deserialize, Debug)]
#[serde(deny_unknown_fields)]
pub struct Link {
    pub id: String,
    pub kind: String,
    pub from: End,
    pub to: End,
}
#[derive(Serialize, Deserialize, Debug)]
#[serde(deny_unknown_fields)]
pub struct End {
    pub board: String,
    pub pin: String,
    pub net: String,
}
fn text(s: &str) -> bool {
    !s.trim().is_empty() && s.chars().count() <= 256 && !s.contains('\0')
}
fn id(s: &str) -> bool {
    text(s)
        && s.bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"_-".contains(&b))
        && !matches!(s, "__proto__" | "prototype" | "constructor")
}
pub fn parse(raw: &str) -> Result<Design, String> {
    let value: serde_json::Value = serde_json::from_str(raw).map_err(|e| e.to_string())?;
    let d: Design = serde_json::from_str(raw).map_err(|e| e.to_string())?;
    if d.version != 1
        || d.boards.is_empty()
        || d.boards.len() > 32
        || d.boards[0].id != "main"
        || d.links.len() > 2000
        || d.pending.len() > 256
        || !d.pending.iter().all(|s| text(s))
    {
        return Err("Expected version 1 and first board main, check item limits".into());
    }
    let mut ids = BTreeSet::new();
    for (i, b) in d.boards.iter().enumerate() {
        if !id(&b.id)
            || !ids.insert(&b.id)
            || !text(&b.name)
            || b.files.is_empty()
            || b.constraints.len() > 1000
            || value["boards"][i].get("pose").is_none()
            || b.pose
                .as_ref()
                .and_then(|p| p.occurrence.as_ref())
                .is_some_and(|s| !text(s))
        {
            return Err(format!("Invalid board or pose: {}", b.id));
        }
        for (role, path) in &b.files {
            if !matches!(
                role.as_str(),
                "board" | "cad" | "mech" | "step" | "bom" | "shell"
            ) || !text(path)
                || path.contains(['\\', ':'])
                || path
                    .split('/')
                    .any(|p| matches!(p, "" | "." | ".." | ".git" | ".airbase"))
            {
                return Err(format!("Invalid file: {role}"));
            }
        }
        let mut refs = BTreeSet::new();
        for c in &b.constraints {
            if !id(&c.reference)
                || !refs.insert(&c.reference)
                || !text(&c.feature)
                || !text(&c.target)
                || !matches!(c.axis.as_str(), "x" | "y" | "xy" | "z" | "xyz")
                || c.tolerance < 0.
                || c.width.is_some_and(|x| x <= 0.)
                || c.height.is_some_and(|x| x <= 0.)
            {
                return Err(format!(
                    "Invalid or duplicate constraint: {}:{}",
                    b.id, c.reference
                ));
            }
        }
    }
    let mut links = BTreeSet::new();
    for l in &d.links {
        if !id(&l.id)
            || !links.insert(&l.id)
            || !matches!(l.kind.as_str(), "cable" | "mate" | "signal")
            || l.from.board == l.to.board
        {
            return Err(format!("Invalid inter-board link: {}", l.id));
        }
        for e in [&l.from, &l.to] {
            if !ids.contains(&e.board)
                || !text(&e.net)
                || !text(&e.pin)
                || !e.pin.split_once('.').is_some_and(|(a, b)| {
                    id(a)
                        && !b.is_empty()
                        && !b.contains(['.', ':'])
                        && !b.chars().any(char::is_whitespace)
                })
            {
                return Err(format!("Invalid endpoint: {}:{}", e.board, e.pin));
            }
        }
    }
    for (path, h) in &d.hashes {
        if !d.boards.iter().any(|b| b.files.values().any(|f| f == path))
            || h.len() != 64
            || !h
                .bytes()
                .all(|v| v.is_ascii_digit() || matches!(v, b'a'..=b'f'))
        {
            return Err(format!("Invalid source digest: {path}"));
        }
    }
    Ok(d)
}
#[test]
fn round_trip() {
    let d = parse(EXAMPLE).unwrap();
    assert_eq!(
        parse(&serde_json::to_string(&d).unwrap())
            .unwrap()
            .links
            .len(),
        1
    );
    for (a, b) in [
        ("panel\"", "main\""),
        ("case.sc", "../case.sc"),
        ("J1.2", "J1"),
        ("0.25", "-1"),
        ("cable", "unknown"),
    ] {
        assert!(parse(&EXAMPLE.replace(a, b)).is_err(), "{a}");
    }
}
