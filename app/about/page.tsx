import Image from "next/image";
import { BuildRobot } from "@/components/BuildRobot";
import { Departments } from "@/components/Departments";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { InterestProvider } from "@/components/Interest";
import { Join } from "@/components/Join";
import { Numbers } from "@/components/Numbers";
import { Soccer } from "@/components/Soccer";
import { Timeline } from "@/components/Timeline";
import { getBuildSteps, getDepartments, getStats, getTimeline } from "@/lib/content";
import { EMAIL, INSTAGRAM, MAPS, site } from "@/lib/site";
import s from "./page.module.css";

const AIMS = [
  "Run hands-on workshops in mechanics, electronics and programming.",
  "Build robots for inter-college competitions.",
  "Bring in people from industry to teach and mentor.",
  "Help members build a portfolio of real projects.",
  "Take on projects that are safe, accessible and useful to people.",
];

export default async function AboutPage() {
  const [timeline, departments, stats, build] = await Promise.all([
    getTimeline(), getDepartments(), getStats(), getBuildSteps(),
  ]);

  return (
    <InterestProvider>
      <Header />
      <main id="main">
        <section className={s.hero}>
          <div className={`wrap ${s.split}`}>
            <div>
              <h1>About the club</h1>
              <p className="lead">
                The Robotics Club at VIT Chennai is a dynamic student-driven community dedicated to innovation,
                learning, and collaboration in robotics and automation. The club provides a platform for students to
                explore cutting-edge technologies such as artificial intelligence, machine learning, and embedded
                systems.
              </p>
              <div className={s.actions}>
                <a className="button" href="#join">How to join</a>
                <a className="button ghost" href="#story">Read our story</a>
              </div>
            </div>
            <Image
              className="photo"
              src="https://ik.imagekit.io/Rifan/robotics-club/about/genesis-1.jpg"
              alt="An underwater ROV built by club members"
              width={1040}
              height={585}
              sizes="(min-width: 900px) 45vw, 92vw"
              priority
            />
          </div>
        </section>

        <section className="section" aria-labelledby="work-title">
          <div className={`wrap ${s.split}`}>
            <div>
              <h2 id="work-title">How we work</h2>
              <p className="lead">
                Through hands-on projects, workshops, and competitions, members enhance their technical skills and
                teamwork abilities. The club also fosters creativity by encouraging students to develop unique robotic
                solutions for real-world challenges.
              </p>
              <h3 className={s.aimsTitle}>What we aim to do</h3>
              <ul className={s.aims}>{AIMS.map((aim) => <li key={aim}>{aim}</li>)}</ul>
            </div>
            <Image
              className="photo"
              src="https://ik.imagekit.io/Rifan/robotics-club/about/genesis-2.jpg"
              alt="An Arduino car with an ultrasonic distance sensor"
              width={1040}
              height={901}
              sizes="(min-width: 900px) 45vw, 92vw"
            />
          </div>
        </section>

        <BuildRobot steps={build} />
        <Timeline initial={timeline} />
        <Numbers initial={stats} />
        <Soccer />
        <Departments initial={departments} />
        <Join departments={departments} />

        <section className="section" aria-labelledby="people-title">
          <div className="wrap">
            <h2 id="people-title">The people behind it</h2>
            <div className={s.people}>
              <Image
                className={s.portrait}
                src="https://ik.imagekit.io/rcvitc/rcweb/team/faculty.webp"
                alt="Dr. Arockia Selvakumar Arockia Doss"
                width={254}
                height={354}
                sizes="254px"
              />
              <div>
                <p className={s.role}>Faculty coordinator</p>
                <h3>Dr. Arockia Selvakumar Arockia Doss</h3>
                <a className="link" href="https://directorycc.vit.ac.in/faculty/50444-dr-arockia-selvakumar" target="_blank" rel="noreferrer">
                  View VIT profile
                </a>
              </div>
              <div className={s.team}>
                <p className={s.role}>Student team</p>
                <h3>Meet the board and the core team</h3>
                <p>The students who run the club, sorted by department.</p>
                <a className="button" href={site("/team")}>See the team</a>
              </div>
            </div>
          </div>
        </section>

        <section className="section" aria-label="Contact details">
          <div className={`wrap ${s.info}`}>
            <div>
              <h2>Find us</h2>
              <p>
                We’re at VIT Chennai. Email us at <a className="link" href={`mailto:${EMAIL}`}>{EMAIL}</a> or message us
                on <a className="link" href={INSTAGRAM} target="_blank" rel="noreferrer">Instagram</a>.
              </p>
              <a className="link" href={MAPS} target="_blank" rel="noreferrer">Open in Google Maps</a>
            </div>
            <div>
              <h2>Certificates</h2>
              <p>
                To verify a certificate from one of our events, or to get a copy of yours, email{" "}
                <a className="link" href={`mailto:${EMAIL}?subject=Certificate%20request`}>{EMAIL}</a> with your name,
                the event, and your team’s registered email address.
              </p>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </InterestProvider>
  );
}
