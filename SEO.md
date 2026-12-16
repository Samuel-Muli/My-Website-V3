# Muli Samuel’s portfolio SEO

The changes are already in the source files. Use the code blocks below for a manual update or review. If you deploy the updated files, skip the copy and paste steps.

## Files and locations

Paths start at the web root for [mulisamuel.name.ng](https://mulisamuel.name.ng/). On cPanel, use the document root assigned to this domain.

| Path | Contents |
| --- | --- |
| `/index.html` | Homepage, search and sharing metadata, Person schema, branding, headings, biography, welcome message, visit form and copyright |
| `/about/index.html`, `/portfolio/index.html`, `/services/index.html`, `/contact/index.html` | Individual previews and fallback links to the four homepage sections |
| `/age-calculator/index.html`, `/unit-converter/index.html` | Tool titles, previews, canonical URLs, header and footer |
| `/Your Age.html`, `/unit converter.html` | Compatibility with previous bookmarks |
| `/styles.css`, `/script.js` | Responsive branding, Nairobi location and typing animation |
| `/img/mark.svg`, `/img/icons.svg` | MS favicon and navigation mark |
| `/img/social/portfolio.jpg` | 1200 × 630 preview made with the existing rotor illustration |
| `/img/social/age-calculator.jpg`, `/img/social/unit-converter.jpg` | 1200 × 630 previews for each tool |
| `/img/rotor-650.webp`, `/img/rotor-1152.webp` | Existing responsive hero images |
| `/robots.txt`, `/sitemap.xml`, `/.htaccess` | Crawling instructions, canonical pages and Apache redirects |

Keep the remaining frontend scripts, CSS, fonts and assets in place. If using the deployment ZIP, extract its contents directly into the domain’s document root. Check that hidden files are included. Preserve any unrelated settings that your host added to `.htaccess`.

The separately deployed Apps Script in `google-sheet-backend.js` has an updated email subject and example page URL. Those changes are optional for indexing. Keep the existing deployment URL, private settings and sheet. Keep backend source, logs, tests and Git files outside the public upload.

## 1. Homepage metadata in `/index.html`

Inside `<head>`, replace the previous block from `<title>` through the closing structured data `</script>`. Keep the charset and viewport above it and the favicon, preload, CSS and runtime scripts below it.

```html
  <title>Muli Samuel | Mechanical Engineer &amp; Software Developer</title>
  <meta name="description" content="Muli Samuel is a Mechanical Engineer &amp; Software Developer in Nairobi, Kenya, studying at Machakos University. Explore his CAD, web and automation projects.">
  <meta name="author" content="Muli Samuel">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="https://mulisamuel.name.ng/">

  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Muli Samuel">
  <meta property="og:locale" content="en_KE">
  <meta property="og:title" content="Muli Samuel | Mechanical Engineer &amp; Software Developer">
  <meta property="og:description" content="Muli Samuel is a Mechanical Engineer &amp; Software Developer in Nairobi, Kenya, studying at Machakos University. Explore his CAD, web and automation projects.">
  <meta property="og:url" content="https://mulisamuel.name.ng/">
  <meta property="og:image" content="https://mulisamuel.name.ng/img/social/portfolio.jpg">
  <meta property="og:image:secure_url" content="https://mulisamuel.name.ng/img/social/portfolio.jpg">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Muli Samuel’s portfolio with a turbine rotor and the title Mechanical Engineer &amp; Software Developer.">

  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:site" content="@Kithome_SaMu">
  <meta name="twitter:creator" content="@Kithome_SaMu">
  <meta name="twitter:title" content="Muli Samuel | Mechanical Engineer &amp; Software Developer">
  <meta name="twitter:description" content="Muli Samuel is a Mechanical Engineer &amp; Software Developer in Nairobi, Kenya, studying at Machakos University. Explore his CAD, web and automation projects.">
  <meta name="twitter:image" content="https://mulisamuel.name.ng/img/social/portfolio.jpg">
  <meta name="twitter:image:alt" content="Muli Samuel’s portfolio with a turbine rotor and the title Mechanical Engineer &amp; Software Developer.">
  <meta name="theme-color" content="#fafaf8">
  <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "Person",
          "@id": "https://mulisamuel.name.ng/#person",
          "name": "Muli Samuel",
          "url": "https://mulisamuel.name.ng/",
          "jobTitle": "Mechanical Engineer & Software Developer",
          "description": "Muli Samuel studies mechanical engineering at Machakos University and builds mechanical prototypes, websites and automation tools in Nairobi, Kenya.",
          "homeLocation": {
            "@type": "Place",
            "name": "Nairobi, Kenya",
            "address": {
              "@type": "PostalAddress",
              "addressLocality": "Nairobi",
              "addressCountry": "Kenya"
            }
          },
          "affiliation": {
            "@type": "CollegeOrUniversity",
            "name": "Machakos University"
          },
          "knowsAbout": [
            "Mechanical engineering",
            "AutoCAD",
            "SolidWorks",
            "3D modeling",
            "Prototyping",
            "Web development",
            "HTML",
            "CSS",
            "JavaScript",
            "React",
            "Python",
            "C++",
            "Data analysis",
            "Automation"
          ],
          "telephone": "+254705244235",
          "contactPoint": {
            "@type": "ContactPoint",
            "contactType": "Project inquiries",
            "url": "https://wa.me/254705244235"
          },
          "sameAs": [
            "https://github.com/Samuel-Muli",
            "https://www.linkedin.com/in/muli-samuel-442259344",
            "https://x.com/Kithome_SaMu",
            "https://www.instagram.com/dulcet265",
            "https://web.facebook.com/samu.muli.92"
          ]
        },
        {
          "@type": "WebSite",
          "@id": "https://mulisamuel.name.ng/#website",
          "name": "Muli Samuel",
          "url": "https://mulisamuel.name.ng/",
          "inLanguage": "en-KE",
          "publisher": {
            "@id": "https://mulisamuel.name.ng/#person"
          }
        },
        {
          "@type": "ProfilePage",
          "@id": "https://mulisamuel.name.ng/",
          "name": "Muli Samuel | Mechanical Engineer & Software Developer",
          "url": "https://mulisamuel.name.ng/",
          "description": "Muli Samuel is a Mechanical Engineer & Software Developer in Nairobi, Kenya, studying at Machakos University. Explore his CAD, web and automation projects.",
          "isPartOf": {
            "@id": "https://mulisamuel.name.ng/#website"
          },
          "mainEntity": {
            "@id": "https://mulisamuel.name.ng/#person"
          },
          "primaryImageOfPage": {
            "@type": "ImageObject",
            "url": "https://mulisamuel.name.ng/img/rotor-1152.webp",
            "width": 1152,
            "height": 1152,
            "caption": "Exploded view of a turbine rotor assembly"
          }
        }
      ]
    }
  </script>
```

The five profile URLs match the Contact section. WhatsApp is the contact channel. Machakos University is the current affiliation. The rotor illustrates the page. The two fragment identifiers in the JSON connect the structured data and do not change navigation links.

## 2. Visible identity and hero in `/index.html`

Use the brand link in the header. Keep the existing navigation that follows it.

```html
      <a class="brand" href="./" data-section="home" aria-label="Muli Samuel, home">
        <svg aria-hidden="true"><use href="img/icons.svg#brand"/></svg>
        <span class="brand-name">Muli Samuel</span>
      </a>
```

In the home section use one main heading, followed by the role and typing controls. The complete role stays available to assistive technology and visitors who prefer reduced motion.

```html
          <h1 id="intro">Muli Samuel</h1>
          <p class="role">
            <span class="role-static">Mechanical Engineer <span>&amp;</span> Software Developer</span>
            <span class="typed-text" aria-hidden="true" hidden></span>
            <button type="button" class="typing-control" aria-label="Pause typing" hidden>
              <svg class="icon" aria-hidden="true"><use href="img/icons.svg#pause"/></svg>
            </button>
          </p>
```

In the rotor figure, keep the caption and use this responsive image.

```html
          <img class="rotor" src="img/rotor-650.webp" srcset="img/rotor-650.webp 650w, img/rotor-1152.webp 1152w"
            sizes="(max-width: 760px) min(85vw, 440px), (min-width: 1400px) 530px, 39vw"
            width="1152" height="1152" fetchpriority="high" alt="Exploded view of a turbine rotor with a silver impeller, bearing and orange housing">
```

In the About section, use this first biography paragraph.

```html
<p>I’m Muli Samuel, a Mechanical Engineer &amp; Software Developer based in Nairobi, Kenya. I study mechanical engineering at Machakos University.</p>
```

The section headings use `h2`, while the individual projects and services use `h3`. Each tool has its own `h1`. The updated HTML also contains the welcome message, modal controls and copyright.

## 3. Root file `/robots.txt`

```text
User-agent: *
Allow: /

Sitemap: https://mulisamuel.name.ng/sitemap.xml
```

## 4. Root file `/sitemap.xml`

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>https://mulisamuel.name.ng/</loc>
    <image:image>
      <image:loc>https://mulisamuel.name.ng/img/rotor-1152.webp</image:loc>
    </image:image>
  </url>
  <url>
    <loc>https://mulisamuel.name.ng/age-calculator/</loc>
  </url>
  <url>
    <loc>https://mulisamuel.name.ng/unit-converter/</loc>
  </url>
</urlset>
```

The three entries are the homepage and two independent tools. The four sections live on the homepage. They keep their own share URLs and use the homepage as their canonical address. Leave old redirects, tracking queries and calculator inputs out of the sitemap.

## 5. Hostname in `/.htaccess`

On Apache, put this rule immediately below `RewriteEngine On` and before the existing HTTPS and route rules. It keeps paths and query parameters when visitors use the old hostname.

```apache
# Keep the canonical hostname, request path and query string on shared links.
RewriteCond %{HTTP_HOST} ^www\.mulisamuel\.name\.ng(?::[0-9]+)?$ [NC]
RewriteRule ^ https://mulisamuel.name.ng%{REQUEST_URI} [R=301,L,NE]
```

Check that the host serves both names over HTTPS and that no control panel or proxy forces a redirect back to `www`. A static host that ignores `.htaccess` needs an equivalent permanent redirect in the hosting settings.

## 6. Checks after deployment

1. Open [the homepage](https://mulisamuel.name.ng/), [robots.txt](https://mulisamuel.name.ng/robots.txt), [sitemap.xml](https://mulisamuel.name.ng/sitemap.xml) and [the social preview](https://mulisamuel.name.ng/img/social/portfolio.jpg) without signing in. Each should return HTTP 200 and the expected content.
2. Check the homepage with the [Rich Results Test](https://search.google.com/test/rich-results) and [Schema Markup Validator](https://validator.schema.org/). Confirm the Person entity, the homepage canonical URL, and the current profile links.
3. In the verified property in [Google Search Console](https://search.google.com/search-console), open **Sitemaps** and submit [sitemap.xml](https://mulisamuel.name.ng/sitemap.xml). Use **URL inspection** on the homepage, run **Test live URL** and choose **Request indexing**. Monitor Page indexing and Performance for the query **Muli Samuel**.
4. Paste the homepage into a WhatsApp draft and check it in [LinkedIn Post Inspector](https://www.linkedin.com/post-inspector/). Check both tools separately. Previously shared links may retain an older cached preview.

Google controls crawling, indexing and rankings. See its [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) and [recrawl guidance](https://developers.google.com/search/docs/crawling-indexing/ask-google-to-recrawl).
