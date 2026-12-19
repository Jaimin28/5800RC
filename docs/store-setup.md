# 5800 RC store setup

Use an unpublished theme and test data until the brand has approved its products and a test order has passed. Keep the storefront password enabled during setup.

## 1. Theme and products

1. In Shopify Admin, add the theme ZIP to the Online Store theme library. Preview the upload. Leave the current published theme in place.
2. Select INR as the catalogue currency for these draft prices. Set the store name, contact email and India fulfilment location. Use one INR market for the initial shipping meter test.
3. Import the supplied **5800-RC-draft-products.csv** in Products. Inspect Shopify's import preview and leave overwrite disabled. The private starter file has 12 snacks with 36 variants, plus one packaging product with three variants. They start as drafts with inventory tracking, zero stock and no overselling. A draft product cannot be purchased or displayed as a normal storefront product.
4. Verify every pack price, comparison price, SKU, weight, stock level, tax setting, product description and dietary tag. Set actual packaging weights. Confirm the dispatch and delivery statements in the product, gifting, FAQ and announcement copy. The sample claims and generated photography need brand approval.
5. Keep the three snack sizes named **40g**, **100g** and **200g**, in that order. Cards use the first variant. Product pages prefer the second available pack unless a variant is selected by URL. Flights require a variant named 40g. Gift boxes require 100g.
6. When ready for private testing, make the test products active, available to the Online Store channel and in stock at the correct location. Keep the store gated. Review how Shopify displays products in other sales channels.

The theme ships with Pop artwork for the original snack handles. Shopify product images take priority. Upload complete branded shots in pack, detail, serving and ingredients order. The theme artwork fallback is limited to this storefront. It cannot populate Shopify checkout, admin thumbnails, product feeds or social previews. Use complete uploaded product photos for launch.

## 2. Collections and navigation

Create these collections with the exact URL handles. Order the snack collection manually if the builder should follow the reference sequence.

| Handle | Products or rule | Use |
| --- | --- | --- |
| `snacks` | Tag equals `rc-snack` | Select as Snack collection in Theme settings |
| `popcorn` | Tag equals `rc-popcorn` | Popcorn cards and collection |
| `roasted` | Tag equals `rc-roasted` | Roasted snacks |
| `protein` | Tag equals `rc-protein` | Protein snacks |
| `bestsellers` | Manual selection in the order below | Homepage All tab |

Reference bestseller order is Truffle Parmesan, Smoked Caramel Sea Salt, Himalayan Pink Salt, Cheese & Herb Protein Puffs, Cocoa Almond Protein Bites, Jalapeño Cheddar Kick, Cracked Pepper Roasted Almonds and Masala Roasted Cashew Mix.

The default Shop all link uses Shopify's all-products collection. The product grid and suggestions hide packaging. Use `Sweet`, `Savoury`, `Spicy`, `Vegan`, `Vegetarian`, `High protein` and `High fibre` tags for the original chips. Filtering and sorting apply to the displayed page of up to 50 items. The snack picker uses up to 50 products. For a larger catalogue, add server-side filtering and pagination to the picker.

The default header, mobile and footer menus reproduce the approved navigation. Optional menu selectors replace those links. Use a two-level menu for the footer and single-level menus for the header and mobile drawer. The home anchors include `#flights`, `#story`, `#reviews` and `#faq`. Check links if sections are removed or left empty.

## 3. Details, reviews and merchandising

In Settings → Custom data → Products, add a JSON product metafield with namespace and key `custom.pop`. Enable storefront access where applicable. For each snack, open the same-named file under the private **product-details** folder, review the information, then paste the complete JSON object into this field. Shopify's [supported CSV columns](https://help.shopify.com/en/manual/products/import-export/using-csv) do not list JSON as a supported product metafield import type.

The JSON files contain draft nutritional values and ingredients for review. Verify against final product labels, including allergen information, before publication. Omit any unverified fields.

| JSON field | Format and purpose |
| --- | --- |
| `category` | One of popcorn, roasted or protein. The theme falls back to the product tag. |
| `short_type`, `short_title` | Short card category and breadcrumb text |
| `notes` | Pairs of tasting words and descriptions |
| `pairings` | Pairs of related product handles and serving suggestions |
| `ingredients`, `storage` | Approved plain text. Include allergen information in ingredients. |
| `nutrition` | Object with serving, calories, protein, carbs, fat and fiber |
| `badges` | Optional array of confirmed labels |
| `rating` | Optional numeric rating from verified feedback. Shopify's reviews.rating metafield takes priority. |

The product page accepts Shopify app blocks. Add genuine customer reviews through the homepage review blocks. The section stays hidden until a block is added. The starter import omits ratings and popularity badges. The mobile hero ticket uses brand text until the editor has an actual batch number and packing date. Update or clear both when the batch changes.

In the editor, select featured snacks, categories, the bestseller collection, three 40g products per flight, and imagery. Leave original handles in place to use the supplied combinations. Flight prices are summed from live variants and each item remains separately editable. Enter the verified free-shipping threshold under Theme settings and match it in Shopify shipping rates. The meter is indicative and uses the storefront cart total, while Shopify determines final eligibility at checkout.

## 4. Gifting

1. Create a page titled Gifting with URL handle `gifting` and assign the **gifting** page template. The route is `/pages/gifting`. If the admin template selector only lists the published theme's templates, test the unpublished template using Shopify's theme editor and assign it when it becomes available.
2. Select the product `gift-packaging` under Theme settings → Gift packaging product. Keep its `rc-packaging` tag. Set variants named **Trio**, **Half Dozen** and **Grand** for three, six and nine slots. The draft prices are ₹99, ₹149 and ₹199. Confirm the actual fees and stock.
3. Edit hamper names, descriptions and comma-separated snack handles in the gifting section. Supply exactly 3, 6 and 9 handles. Keep the home teaser Trio handles in sync. The editor expects no spaces between teaser handles.
4. Test regular snacks, two different gift boxes, a repeated flavour and a custom message together. Inspect the final order in Admin. One packaging line carries Box, Ribbon, To, From and Message. Each snack has a Gift box label. The private line properties `_rc_group`, `_rc_size` and `_rc_slot` identify related lines and positions. Match the group IDs when packing multiple copies of the same box. The optional whole-order gift switch sends the cart attributes Gift and Gift message when the checkout form is submitted.
5. Configure a price-free packing slip for gifts and train fulfilment staff to print the card and match the ribbon. Check whether the fulfilment service reads private properties. The theme cannot change warehouse or notification templates.

The drawer groups related lines visually. Shopify checkout and orders list the individual snacks and packaging. Group changes are coordinated by the storefront. If server-enforced composition or one bundled checkout line is required, use a compatible [mix-and-match bundle integration](https://help.shopify.com/en/manual/products/bundles/eligibility-and-considerations) and retest discounts, inventory and returns.

## 5. Before accepting orders

- Configure payment providers, shipping zones and rates, tax settings, customer notifications, branded checkout and customer accounts in Shopify. Enable only supported payment methods and confirm that the payment labels and shipping copy match the store. Review the [checkout branding options](https://help.shopify.com/en/manual/checkout-settings/customize-checkout-configurations).
- Set shipping, refund, privacy and terms policies. Verify the contact form reaches the correct inbox, newsletter signups appear on the customer record, and consent and subscription settings work as intended. Configure analytics and marketing automations separately if required.
- Preview real products and the out-of-stock states on desktop and mobile. Try the shop menu, predictive search, combined filters, deep links, all pack sizes, sticky add button, flights, gifts and cart edits. Test keyboard use and reduced motion.
- Place test orders through Shopify's test payment mode. Verify discounts, shipping below and above the threshold, taxes, payment failures, inventory changes, gift messages, packing slips, email receipts, refunds and cancellations. Switch payment providers out of test mode only after completion.
- Record the tested theme version and keep a backup of the previous live theme. Publishing is a separate release decision. No Git action in this project publishes to Shopify.
