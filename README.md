# Robotics Club, VIT Chennai: About page 

A rebuild of [rcvitc.in/about](https://rcvitc.in/about) in Next.js, in the site's own colours, type and style.

**Live:** https://rcvitc-about-tawny.vercel.app/about
**Built by:** V M Suprajha 

## The idea

The club runs Line Follower at TechnoVIT, so the club's story is a line follower track. As you scroll, a robot
drives down the line from one milestone to the next.

It isn't a canned animation. A sensor bar reads how far the line is from the robot's centre, and the robot steers in
proportion, 33 times a second. Visitors can change the gain: too low and it cuts corners, too high and it twitches.

## What's on the page

- **Build a robot with us:** a 3D robot that assembles itself as you scroll. Blueprint parts snap on one at a time, it
  powers up, its eyes follow the cursor, and the camera moves overhead to hand it over to the story track.
- **Our story:** the track, with ten milestones. **Drive** plays it hands-free.
- **Your turn to drive:** a robo soccer game. Drive with the arrow keys or a thumb stick, scoop up the ball and kick it
  past a robot keeper. It remembers your best time on your device.
- **Numbers:** counters that roll into place, and highlights linked to their events.
- **Departments:** cards with LED matrix icons that flip to show what you'd do.
- **How to join:** three steps, and a picker that writes your message and fills in the contact form.
- **People, Find us, Certificates, contact form:** kept from the current page, plus a link to the Team page.

It works from 320 px up, by keyboard, with reduced motion, and shows all its content without JavaScript.

## Run it

Needs Node 22.18 or newer.

```bash
npm install
npm run dev      # http://localhost:3000/about
npm test         # drives the robot down test tracks
npm run build
```

## Deploy

Import the repo at [vercel.com/new](https://vercel.com/new) and keep the default settings. To make the contact form
deliver, set `CONTACT_WEBHOOK_URL` to a Discord or Slack webhook. Without it, the form asks people to email instead.

## Docs

- [Architecture](docs/ARCHITECTURE.md): file layout, data flow and how the robot works
- [API](docs/API.md): the routes and what they return
- [Content](docs/CONTENT.md): where each fact came from, and what still needs confirming
- [Changelog](docs/CHANGELOG.md)
