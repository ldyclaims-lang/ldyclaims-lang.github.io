# LDY redesign: design brief

## Who it is for
An Israeli driver, minutes to days after an accident, on a phone, stressed, distrustful of insurers.
Within three seconds the page has to say: serious people, a real person (Dana), and they will handle it for me.

## Content inventory (nothing may be lost)
Hero · insurer strip · claim journey (4 stations) · 6 services · how it works (3 steps + 3 case sheets) ·
6 Google reviews · claim form (4 steps) · 5 FAQ · contact · power-of-attorney page.

Form fields (union of the current sketch and the live Gravity Form on ldy.co.il):
first name*, last name*, mobile*, email, how did you find us, insured? (insurer / not insured)* → insurer name,
event description*, date*, time*, driver in the car? → driver licence upload, full address,
third-party claim?* → third-party vehicle licence upload + offending vehicle number,
vehicle licence upload (max 2), scene photos (max 3),
repaired?* → yes: garage name, assessor name · no: need (global report / total loss), assessor name,
consent to store the details*.
Submit behaviour of the current site: no network request; the form resets and navigates to `power-of-attorney.html`.

## Three directions

### 1. "שקט" (calm authority)
Deep ink navy, warm off-white, one gold accent, serif Hebrew display.
Palette: #0E1A2B · #F5F1E8 · #B8893A · #5B6470. Fonts: Frank Ruhl Libre + Assistant.
Hero: centred headline over paper, Dana's portrait below, a thin gold rule.
Risk: the cream-and-serif look is the most common "premium" template right now. Trustworthy, not memorable.

### 2. "דנה בצד שלך" (human advocate)
Warm sand and clay, Dana's photo large, editorial magazine layout, quotes as pull-quotes.
Palette: #2B2622 · #F3E9DC · #B5532F · #7B8C6F. Fonts: Noto Serif Hebrew + Rubik.
Hero: Dana full-height on one side, a handwritten-feel line "אני על זה".
Risk: the only photo we have is 500px with a baked-in logo. A direction that leans on photography would look cheap until a shoot happens.

### 3. "הקו" (the gold thread): chosen
The LDY logo draws a car with one continuous gold line. The site takes that literally: one gold thread
runs from the accident, through Dana's case file, to the insurer, and ends at the payment. It is the hero film,
it is the scroll timeline, and it is the form's progress bar.
Palette: ink #0B1D33 · deep #12294A · mist #EEF2F5 · paper #FFFFFF · gold #C9A24B · bronze (text on light) #765510 · paid green #1E8E66.
Fonts: Frank Ruhl Libre (display, 500/700) + Assistant (text, 400/600/700).
Hero: night-ink stage. Right: headline and two calls to action (open a claim, call Dana). Left: a camera follows the
gold thread through five scenes drawn in SVG line art, ending on "התקבל תשלום ₪40,000 · סכום להמחשה".

Why this one: it is the only direction that comes out of the brand's own mark, it does not depend on photography
we do not have, it gives the requested "claim journey" a reason to exist beyond decoration (the thread is the promise:
someone holds the line from start to finish), and cool mist + ink + gold avoids the cream/terracotta template look.
Dana still appears as the person holding the thread: in the hero, inside the film, next to the form and in the contact block.

## Rules
- Gold is for the thread, icons and primary actions. Never for body text on light (bronze is used there for AA contrast).
- One stroke weight for every icon (1.6 on a 24 grid), round caps.
- Motion: the hero film is the one orchestrated moment. Everything else answers scroll or a user action.
- Every amount carries "סכום להמחשה".
- No invented numbers. The only statistic shown is "15 ביקורות ב-Google", taken from the Trustindex widget on ldy.co.il.
