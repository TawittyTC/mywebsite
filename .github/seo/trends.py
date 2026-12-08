#!/usr/bin/env python3
import json
import sys
import xml.etree.ElementTree as ElementTree

from check import fetch

TRENDS_FEED = "https://trends.google.com/trending/rss?geo={country}"
COUNTRIES = ("TH", "US")
NAMESPACE = {"ht": "https://trends.google.com/trending/rss"}
NEWS_PER_TOPIC = 3


def text_of(element, path):
    found = element.find(path, NAMESPACE)
    return (found.text or "").strip() if found is not None else ""


def trends(country):
    result = fetch(TRENDS_FEED.format(country=country), timeout=15)
    if result["status"] != 200:
        return {"error": str(result["status"])}
    topics = []
    for item in ElementTree.fromstring(result["body"]).iter("item"):
        news = [{"headline": text_of(news_item, "ht:news_item_title"),
                 "source": text_of(news_item, "ht:news_item_source"),
                 "url": text_of(news_item, "ht:news_item_url")}
                for news_item in item.findall("ht:news_item", NAMESPACE)[:NEWS_PER_TOPIC]]
        topics.append({"topic": text_of(item, "title"), "searches": text_of(item, "ht:approx_traffic"),
                       "date": text_of(item, "pubDate"), "news": news})
    return topics


def main():
    collected = {}
    for country in COUNTRIES:
        try:
            collected[country] = trends(country)
        except Exception as error:
            collected[country] = {"error": type(error).__name__}
    print(json.dumps({"google_trends_today": collected}, ensure_ascii=False))


if __name__ == "__main__":
    sys.exit(main())
