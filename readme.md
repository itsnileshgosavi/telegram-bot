# Telegram Bot

## Setup

1. Create a .env file in the root directory
2. Add the following variables:
   BOT_TOKEN=your_bot_token
   SECRET_ROUTE=your_secret_route

## Run

```bash
npm run dev
```

## Deploy

```bash
npm run build
npm start
```

## API Endpoints

### Send Message

```http
POST /send-message

{
  "chatId": "your_chat_id",
  "text": "your_text"
}
```

### Send Product

```http
POST /send-product

{
  "url": "your_url",
  "chatId": "your_chat_id",
  "title": "your_title",
  "price": "your_price",
  "description": "your_description"
}
```
