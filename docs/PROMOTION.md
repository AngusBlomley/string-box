# StringBox promotion plan

Last updated 6 December 2026.

## Done

| What | Status |
|---|---|
| SEO fixes: own title, description and canonical link on every page; Open Graph share image; `LocalBusiness` schema; location in the home page title and `<h1>`; `robots.txt`; generated `sitemap.xml` | Live |
| Blog at `/blog` ("Advice" in the menu) with 9 posts (beginner strings and hybrid stringing added 7 December 2026) | Live |
| Away mode until 5 February 2027 (owner away): notice bar, drop-offs from 5 Feb, post from 2 Feb | Live; switches off by itself |
| "How did you hear about us?" at booking (order board and new-booking email) | Live |
| Google Search Console: `sc-domain:stringbox.co.uk` (covers https, http and www), verified by DNS TXT under ablomley01; sitemap submitted | Done |
| Bing Webmaster Tools: imported from Search Console (stringbox.co.uk only, with the sitemap) | Done |
| Cloudflare Web Analytics: automatic setup, no cookies | Done |

## Next steps (in order)

1. **Google Business Profile** (business.google.com). This is the most important step for local customers. Category: "Tennis racquet stringing service" (or the closest match). Add the drop-off address, Mon to Fri 10am to 9pm, the website, photos of the stringing machine and finished racquets, and the prices. Google verifies by video or postcard **at the address**, so Tim has to do that part. Once it's live, add a "Leave us a Google review" link to the "on its way back" email (`email.js`, kind `returned`).
2. **Local tennis clubs and coaches** (best value). For each club, make a promo code (e.g. `DONAGHADEE10`) in `PROMO_CODES`, put up a flyer with a QR code to `/stringing`, and offer to pick up or drop off racquets at the club once a week. Coaches see every broken string; offer them a code for their players.
3. **Local Facebook groups** (Donaghadee, Millisle, Bangor, Newtownards, Ards and North Down noticeboards, local tennis groups). One post per group, following each group's rules. Many only allow business posts on set days.
4. **Reddit**: low effort, low expectations. One post in r/northernireland (check the rules on self-promotion first). In r/tennis and r/10s, never post links; answer stringing questions properly, with the site in the profile.
5. **Blog**: 1 or 2 posts a month. Ideas: best strings for beginners; hybrid stringing explained; how long a restring takes; restringing before the summer season; badminton and squash (only if Tim strings them); natural gut care.
6. **Monthly check** (ask Claude): Search Console queries and pages, Bing, Cloudflare visits, and the "heard about us" answers plus promo-code use from the order board.

## Drafts ready to post

### Facebook (local groups)

> 🎾 **Racquet restringing in Donaghadee**
>
> Hi all. My dad has been stringing tennis racquets by hand for 40 years and now runs StringBox from Donaghadee. Restrings from £25 with the string included, usually done within 2 working days. Drop off Monday to Friday, 10am to 9pm, or post it in from anywhere in the UK (tracked return £5).
>
> Book in two minutes at https://stringbox.co.uk. Any questions about strings or tension, just ask below.

### Reddit (r/northernireland, if the rules allow)

> **Title:** My dad's started a racquet restringing service in Donaghadee, after 40 years of stringing
>
> He's strung tennis racquets by hand for decades and has finally put it online: book on the site, then drop it off in Donaghadee or post it from anywhere in the UK. From £25 with string included, usually back within a couple of working days. Site: stringbox.co.uk. Happy to answer any string or tension questions here, and feedback on the site is welcome.

### Email or message to a club or coach

> Subject: Racquet restringing for [club] members
>
> Hello [name],
>
> I'm Tim from StringBox in Donaghadee. I've been stringing racquets by hand for 40 years and now take bookings online at stringbox.co.uk: from £25 with string included, usually ready within 2 working days.
>
> I'd like to offer [club] members 10% off with the code [CODE], and I'm happy to collect and return racquets at the club if that helps. Could I put a small poster on your noticeboard?
>
> Thanks,
> Tim
