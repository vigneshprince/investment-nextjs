"use server";

import * as cheerio from "cheerio";

export async function getLatestPrice(ticker) {
  if (!ticker) {
    return { success: false, error: "Ticker is required" };
  }

  try {
    // Ticker format expected: ".INX:INDEXSP" or full URL
    // URL: https://www.google.com/finance/quote/.INX:INDEXSP
    let url;
    if (ticker.startsWith("http://") || ticker.startsWith("https://")) {
      url = ticker;
    } else {
      url = `https://www.google.com/finance/quote/${ticker}`;
    }
    
    // We need a User-Agent to avoid being blocked immediately, though Google Finance is relatively open
    const response = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      next: { revalidate: 60 } // Cache for 60 seconds
    });

    if (!response.ok) {
      return { success: false, error: `Failed to fetch data: ${response.status} ${response.statusText}` };
    }

    const html = await response.text();
    const $ = cheerio.load(html);

    // Primary method: Look for data-last-price attribute which contains raw number
    let price = parseFloat($('[data-last-price]').first().attr('data-last-price'));
    let priceText = "";

    if (!isNaN(price)) {
      priceText = price.toString();
    } else {
      // Fallback: Class based selector
      priceText = $(".YMlKec.fxKbKc").first().text() || $(".YMlKec").first().text();
      
      if (!priceText) {
        return { success: false, error: "Price not found in page structure" };
      }

      // Clean up the price string (remove currency symbol, commas, etc.)
      const cleanPrice = priceText.replace(/[^0-9.]/g, "");
      price = parseFloat(cleanPrice);
    }

    return { 
      success: true, 
      price, 
      formatted: priceText,
      ticker 
    };

  } catch (error) {
    console.error("Error scraping stock price:", error);
    return { success: false, error: error.message };
  }
}
