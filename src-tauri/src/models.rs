use serde::{Deserialize, Serialize};

#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct Anime {
    pub id: i64,
    pub title: String,
    pub url: String,
    pub image: String,
    pub description: String,
    pub tag: String,
}

#[derive(Clone, Serialize, Deserialize, Debug)]
pub struct A {
    pub title: String,
    pub image: String,
    // MyAnimeList's "Type:" (TV, Movie, OVA...), empty when the page has none
    pub media_type: String,
}
