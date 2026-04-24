use serde::{Deserialize, Serialize};

#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct Anime {
    pub id: i64,
    pub title: String,
    pub url: String,
    pub image: String,
    pub to_watch: bool,
    pub description: String,
    pub tag: String,
}
