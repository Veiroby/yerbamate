export type ContentPageId = "home" | "about" | "contact" | "cart";

export type ContentBlock = {
  id: string;
  label: string;
  group: string;
  pages: ContentPageId[] | "all";
  type: "text" | "image" | "link";
  textKey: string;
  hrefKey?: string;
  altKey?: string;
  multiline?: boolean;
  template?: boolean;
  attr?: "placeholder";
  hint?: string;
};

export type EditorBlock = ContentBlock & {
  value: string;
  hrefValue: string;
  altValue: string;
  defaultValue: string;
  hrefDefault: string;
  altDefault: string;
  overridden: boolean;
  hrefOverridden: boolean;
  altOverridden: boolean;
};

export const CONTENT_PAGES: { id: ContentPageId; label: string; path: string }[] = [
  { id: "home", label: "Home", path: "" },
  { id: "about", label: "About", path: "/about" },
  { id: "contact", label: "Contact", path: "/contact" },
  { id: "cart", label: "Cart", path: "/cart" },
];

export const CONTENT_BLOCKS: ContentBlock[] = [
  { id: "header.promo", label: "Announcement", group: "Header", pages: "all", type: "text", textKey: "promo.signUpText", multiline: true },
  { id: "header.promoCta", label: "Announcement link", group: "Header", pages: "all", type: "text", textKey: "promo.signUpNow" },
  { id: "header.search", label: "Search label", group: "Header", pages: "all", type: "text", textKey: "nav.search" },
  { id: "header.bag", label: "Bag label", group: "Header", pages: "all", type: "text", textKey: "design.bag", template: true, hint: "Use {count} for the number of items." },
  { id: "header.brand", label: "Brand name", group: "Header", pages: "all", type: "text", textKey: "footer.brandName" },

  { id: "hero.image", label: "Hero photo (desktop)", group: "Hero", pages: ["home"], type: "image", textKey: "design.heroImage", altKey: "hero.imageAlt" },
  { id: "hero.imageMobile", label: "Hero photo (phone)", group: "Hero", pages: ["home"], type: "image", textKey: "design.heroImageMobile", altKey: "hero.imageAlt", hint: "Leave empty to reuse the desktop photo on phones. Switch the preview to phone width to click it." },
  { id: "hero.heading", label: "Hero heading", group: "Hero", pages: ["home"], type: "text", textKey: "hero.heading", multiline: true, hint: "Each line of the heading is a new line." },
  { id: "hero.eyebrow", label: "Hero eyebrow", group: "Hero", pages: ["home"], type: "text", textKey: "hero.eyebrow", hint: "Leave empty to hide this line." },
  { id: "hero.subheading", label: "Hero subheading", group: "Hero", pages: ["home"], type: "text", textKey: "hero.subheading", multiline: true },
  { id: "hero.shop", label: "Hero button", group: "Hero", pages: ["home"], type: "link", textKey: "hero.shopNow", hrefKey: "hero.shopHref", hint: "Link is a site path such as /products, or a full https URL." },
  { id: "hero.socialProof", label: "Hero social line", group: "Hero", pages: ["home"], type: "text", textKey: "hero.socialProof", multiline: true, hint: "Optional. Leave empty to show the follower line instead." },
  { id: "hero.followers", label: "Hero follower line", group: "Hero", pages: ["home"], type: "text", textKey: "hero.followersLine", template: true, hint: "Use {username} and {count}." },

  { id: "home.yerba.eyebrow", label: "Yerba eyebrow", group: "Product sections", pages: ["home"], type: "text", textKey: "home.sections.yerba.eyebrow" },
  { id: "home.yerba.title", label: "Yerba heading", group: "Product sections", pages: ["home"], type: "text", textKey: "home.sections.yerba.title" },
  { id: "home.yerba.viewAll", label: "Yerba view-all link", group: "Product sections", pages: ["home"], type: "link", textKey: "home.sections.viewAll", hrefKey: "home.sections.yerba.href" },
  { id: "home.gourds.eyebrow", label: "Gourds eyebrow", group: "Product sections", pages: ["home"], type: "text", textKey: "home.sections.gourds.eyebrow" },
  { id: "home.gourds.title", label: "Gourds heading", group: "Product sections", pages: ["home"], type: "text", textKey: "home.sections.gourds.title" },
  { id: "home.gourds.viewAll", label: "Gourds view-all link", group: "Product sections", pages: ["home"], type: "link", textKey: "home.sections.viewAll", hrefKey: "home.sections.gourds.href" },
  { id: "home.more.eyebrow", label: "More eyebrow", group: "Product sections", pages: ["home"], type: "text", textKey: "home.sections.more.eyebrow" },
  { id: "home.more.title", label: "More heading", group: "Product sections", pages: ["home"], type: "text", textKey: "home.sections.more.title" },
  { id: "home.more.viewAll", label: "More view-all link", group: "Product sections", pages: ["home"], type: "link", textKey: "home.sections.viewAll", hrefKey: "home.sections.more.href" },
  { id: "home.carousel.add", label: "Carousel add button", group: "Product sections", pages: ["home"], type: "text", textKey: "home.carousel.add" },
  { id: "home.carousel.bestseller", label: "Bestseller badge", group: "Product sections", pages: ["home"], type: "text", textKey: "home.carousel.bestseller" },
  { id: "home.card.add", label: "Product card button", group: "Product sections", pages: ["home"], type: "text", textKey: "design.addToBag" },

  { id: "roots.image", label: "Roots photo", group: "Roots", pages: ["home"], type: "image", textKey: "design.rootsImage" },
  { id: "roots.eyebrow", label: "Roots eyebrow", group: "Roots", pages: ["home"], type: "text", textKey: "design.rootsEyebrow" },
  { id: "roots.line1", label: "Roots heading line 1", group: "Roots", pages: ["home"], type: "text", textKey: "design.rootsLine1" },
  { id: "roots.line2", label: "Roots heading line 2", group: "Roots", pages: ["home"], type: "text", textKey: "design.rootsLine2" },
  { id: "story.intro", label: "Our story", group: "Roots", pages: ["home", "about"], type: "text", textKey: "about.intro", multiline: true },
  { id: "roots.link", label: "Roots link", group: "Roots", pages: ["home"], type: "link", textKey: "design.rootsLink", hrefKey: "design.rootsHref" },

  { id: "brew.eyebrow", label: "Brewing eyebrow", group: "Brewing", pages: ["home"], type: "text", textKey: "design.brewEyebrow" },
  { id: "brew.title", label: "Brewing heading", group: "Brewing", pages: ["home"], type: "text", textKey: "design.brewTitle" },
  { id: "brew.link", label: "Brewing link", group: "Brewing", pages: ["home"], type: "link", textKey: "design.brewLink", hrefKey: "design.brewHref" },
  { id: "brew.1.title", label: "Brewing step 1 title", group: "Brewing", pages: ["home"], type: "text", textKey: "design.brew1Title" },
  { id: "brew.1.body", label: "Brewing step 1 text", group: "Brewing", pages: ["home"], type: "text", textKey: "mateGuide.step1", multiline: true },
  { id: "brew.2.title", label: "Brewing step 2 title", group: "Brewing", pages: ["home"], type: "text", textKey: "design.brew2Title" },
  { id: "brew.2.body", label: "Brewing step 2 text", group: "Brewing", pages: ["home"], type: "text", textKey: "mateGuide.step3", multiline: true },
  { id: "brew.3.title", label: "Brewing step 3 title", group: "Brewing", pages: ["home"], type: "text", textKey: "design.brew3Title" },
  { id: "brew.3.body", label: "Brewing step 3 text", group: "Brewing", pages: ["home"], type: "text", textKey: "mateGuide.step6", multiline: true },

  { id: "instagram.eyebrow", label: "Instagram eyebrow", group: "Instagram", pages: ["home"], type: "text", textKey: "design.instagramEyebrow" },
  { id: "instagram.title", label: "Instagram heading", group: "Instagram", pages: ["home"], type: "text", textKey: "design.instagram" },
  { id: "instagram.follow", label: "Instagram follow label", group: "Instagram", pages: ["home"], type: "text", textKey: "design.instagramFollow" },

  { id: "news.eyebrow", label: "Newsletter eyebrow", group: "Newsletter", pages: ["home"], type: "text", textKey: "design.newsEyebrow" },
  { id: "news.title", label: "Newsletter heading", group: "Newsletter", pages: ["home"], type: "text", textKey: "design.newsTitle" },
  { id: "news.body", label: "Newsletter text", group: "Newsletter", pages: ["home"], type: "text", textKey: "design.newsBody", multiline: true },
  { id: "news.placeholder", label: "Newsletter email placeholder", group: "Newsletter", pages: ["home"], type: "text", textKey: "newsletter.placeholderDark", attr: "placeholder" },
  { id: "news.cta", label: "Newsletter button", group: "Newsletter", pages: ["home"], type: "text", textKey: "design.newsCta" },
  { id: "news.legal", label: "Newsletter legal line", group: "Newsletter", pages: ["home"], type: "text", textKey: "design.newsLegal", multiline: true },

  { id: "about.title", label: "About heading", group: "About", pages: ["about"], type: "text", textKey: "about.title" },

  { id: "contact.title", label: "Contact heading", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.title" },
  { id: "contact.message", label: "Contact introduction", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.messagePrompt", multiline: true },
  { id: "contact.info", label: "Contact details", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.additionalInfo", multiline: true },
  { id: "contact.labelName", label: "Name label", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.labelName" },
  { id: "contact.placeholderName", label: "Name placeholder", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.placeholderName", attr: "placeholder" },
  { id: "contact.labelEmail", label: "Email label", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.labelEmail" },
  { id: "contact.placeholderEmail", label: "Email placeholder", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.placeholderEmail", attr: "placeholder" },
  { id: "contact.labelOrder", label: "Order number label", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.labelOrderNumber" },
  { id: "contact.optional", label: "Optional label", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.optional" },
  { id: "contact.placeholderOrder", label: "Order number placeholder", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.placeholderOrderNumber", attr: "placeholder" },
  { id: "contact.labelMessage", label: "Message label", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.labelMessage" },
  { id: "contact.placeholderMessage", label: "Message placeholder", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.placeholderMessage", attr: "placeholder" },
  { id: "contact.send", label: "Send button", group: "Contact", pages: ["contact"], type: "text", textKey: "contact.send" },

  { id: "cart.heading", label: "Cart heading", group: "Cart", pages: ["cart"], type: "text", textKey: "design.yourBag", template: true, hint: "Use {count} for the number of items." },
  { id: "cart.continue", label: "Continue shopping", group: "Cart", pages: ["cart"], type: "text", textKey: "cart.continueShopping" },
  { id: "cart.empty", label: "Empty cart text", group: "Cart", pages: ["cart"], type: "text", textKey: "cart.empty", multiline: true },
  { id: "cart.shop", label: "Empty cart shop link", group: "Cart", pages: ["cart"], type: "text", textKey: "cart.shop" },
  { id: "cart.reminderTitle", label: "Reminder title", group: "Cart", pages: ["cart"], type: "text", textKey: "cart.getReminder", hint: "Shown when the cart has items." },
  { id: "cart.reminderPlaceholder", label: "Reminder placeholder", group: "Cart", pages: ["cart"], type: "text", textKey: "cart.reminderPlaceholder", attr: "placeholder" },
  { id: "cart.reminderSubmit", label: "Reminder button", group: "Cart", pages: ["cart"], type: "text", textKey: "cart.reminderSubmit" },

  { id: "footer.tagline", label: "Footer tagline", group: "Footer", pages: "all", type: "text", textKey: "footer.tagline", multiline: true, hint: "Each line of the tagline is a new line." },
  { id: "footer.shopTitle", label: "Shop column title", group: "Footer", pages: "all", type: "text", textKey: "design.footerShop" },
  { id: "footer.discoverTitle", label: "Discover column title", group: "Footer", pages: "all", type: "text", textKey: "design.footerDiscover" },
  { id: "footer.helpTitle", label: "Help column title", group: "Footer", pages: "all", type: "text", textKey: "design.footerHelp" },
  { id: "footer.roots", label: "Discover: our roots", group: "Footer", pages: "all", type: "link", textKey: "design.navRoots", hrefKey: "design.navRootsHref" },
  { id: "footer.brew", label: "Discover: how to brew", group: "Footer", pages: "all", type: "link", textKey: "design.howToBrew", hrefKey: "design.howToBrewHref", hint: "Use #brewing to jump to the guide on the home page." },
  { id: "footer.journal", label: "Discover: journal", group: "Footer", pages: "all", type: "link", textKey: "design.journal", hrefKey: "design.journalHref" },
  { id: "footer.contact", label: "Help: contact", group: "Footer", pages: "all", type: "link", textKey: "footer.contact", hrefKey: "footer.contactHref" },
  { id: "footer.shipping", label: "Help: shipping", group: "Footer", pages: "all", type: "link", textKey: "footer.shippingPolicy", hrefKey: "footer.shippingPolicyHref" },
  { id: "footer.copyright", label: "Copyright line", group: "Footer", pages: "all", type: "text", textKey: "footer.copyrightLine", template: true, hint: "Use {year} for the current year." },
  { id: "footer.privacy", label: "Privacy link", group: "Footer", pages: "all", type: "link", textKey: "footer.privacy", hrefKey: "footer.privacyHref" },
  { id: "footer.terms", label: "Terms link", group: "Footer", pages: "all", type: "link", textKey: "footer.termsOfService", hrefKey: "footer.termsHref" },
  { id: "footer.instagram", label: "Instagram label", group: "Footer", pages: "all", type: "text", textKey: "design.instagram" },
  { id: "footer.region", label: "Region line", group: "Footer", pages: "all", type: "text", textKey: "design.region" },
  { id: "footer.company", label: "Company details", group: "Footer", pages: "all", type: "text", textKey: "footer.companyBaseInfo", multiline: true },

  { id: "cookies.kicker", label: "Cookie title", group: "Cookie banner", pages: "all", type: "text", textKey: "cookies.kicker", hint: "The banner is hidden in the preview until you select one of these blocks." },
  { id: "cookies.lead", label: "Cookie explanation", group: "Cookie banner", pages: "all", type: "text", textKey: "cookies.lead", multiline: true },
  { id: "cookies.continue", label: "Cookie agreement lead-in", group: "Cookie banner", pages: "all", type: "text", textKey: "cookies.continue" },
  { id: "cookies.terms", label: "Cookie terms link", group: "Cookie banner", pages: "all", type: "link", textKey: "cookies.termsLink", hrefKey: "footer.termsHref" },
  { id: "cookies.and", label: "Cookie “and”", group: "Cookie banner", pages: "all", type: "text", textKey: "cookies.and" },
  { id: "cookies.privacy", label: "Cookie privacy link", group: "Cookie banner", pages: "all", type: "link", textKey: "cookies.privacyLink", hrefKey: "footer.privacyHref" },
  { id: "cookies.essential", label: "Essential cookies button", group: "Cookie banner", pages: "all", type: "text", textKey: "cookies.essentialOnly" },
  { id: "cookies.accept", label: "Accept cookies button", group: "Cookie banner", pages: "all", type: "text", textKey: "cookies.acceptAll" },
];

export function blocksForPage(page: ContentPageId): ContentBlock[] {
  return CONTENT_BLOCKS.filter((block) => block.pages === "all" || block.pages.includes(page));
}

export function catalogKeys(): Set<string> {
  const keys = new Set<string>();
  for (const block of CONTENT_BLOCKS) {
    keys.add(block.textKey);
    if (block.hrefKey) keys.add(block.hrefKey);
    if (block.altKey) keys.add(block.altKey);
  }
  return keys;
}

export function imageContentKeys(): Set<string> {
  return new Set(CONTENT_BLOCKS.filter((block) => block.type === "image").map((block) => block.textKey));
}
