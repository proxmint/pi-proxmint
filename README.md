# pi-proxmint

A [Pi](https://pi.dev) extension: the agent reads a web page as a visitor from the country you name, through
[Proxmint](https://proxmint.com) residential, mobile or datacenter IPs.

```bash
export PROXMINT_API_KEY="pmk_..."   # Settings in the dashboard: https://proxmint.com/dashboard/settings
pi install npm:pi-proxmint
```

Then ask in your own words:

> Open https://example.com/pricing as a visitor from Germany and from Brazil. Which prices differ?

## Tools

| Tool | What the model gets |
|---|---|
| `proxmint_fetch` | One page: status, final URL (up to 5 redirects), title, and the page as readable text or raw HTML, cut at 50 KB or 2,000 lines. It picks a two-letter `country`, a `product` (`residential` by default, `premium-residential`, `mobile`, `datacenter`) and a `format`. Every call gets a new IP. |
| `proxmint_account` | Wallet balance, and for each product its status and the data used and left. Passwords are never returned. |

## How it works

The extension calls the hosted [Proxmint MCP server](https://proxmint.com/docs/mcp), which fetches the page through
your product's proxy and sends back the result. The proxy password never reaches your machine or the model. API keys
are read-only: they can't buy, pay or change settings.

Each fetch uses the data of your product. JavaScript on the page is not run. When a fetch fails, for example because
the product is out of data or no IP matches the country, the result says why, so the agent can react.

The account needs data on the product you use: [prices](https://proxmint.com/pricing) are per GB, with no
subscription, and data never expires. To run a whole program through a proxy instead, see the
[quickstart](https://proxmint.com/docs/quickstart).

Use it for pages you may access. The [acceptable use policy](https://proxmint.com/aup) applies.

## License

MIT
