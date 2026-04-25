use crate::models::A;
use reqwest;
use scraper::{Html, Selector};

pub async fn get_new_anime(url: &str) -> Result<A, Box<dyn std::error::Error>> {
    let client = reqwest::Client::new();
    let resp = client
        .get(url)
        .header("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36")
        .send()
        .await?;
    let body = resp.text().await?;

    let document = Html::parse_document(&body);

    let title_selector = Selector::parse("meta[property='og:title']").unwrap();
    let img_selector = Selector::parse("meta[property='og:image']").unwrap();

    let title = document
        .select(&title_selector)
        .next()
        .ok_or("Title not found")?
        .value()
        .attr("content")
        .ok_or("Title content not found")?
        .to_string();

    let image = document
        .select(&img_selector)
        .next()
        .ok_or("Image not found")?
        .value()
        .attr("content")
        .ok_or("Image content not found")?
        .to_string();

    Ok(A { title, image })
}
