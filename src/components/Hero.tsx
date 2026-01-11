import { Dumbbell, TrendingUp, Zap, Flame, ChevronRight } from 'lucide-react';
import styles from '../styles/Hero.module.css';
import logo from '/goodStraitFitLogo.png';
import { Link } from 'react-router-dom';

const FEATURES = [
  {
    icon: Zap,
    title: 'Log in 2 Taps',
    description: 'No friction. Just results. Log sets faster than ever before.',
  },
  {
    icon: TrendingUp,
    title: 'See Your Growth',
    description: 'Watch your PRs stack up. Every rep counts toward something bigger.',
  },
  {
    icon: Dumbbell,
    title: 'Your Program, Your Way',
    description: 'Build routines that fit your life. Adapt as you evolve.',
  },
  {
    icon: Flame,
    title: 'Stay in the Zone',
    description: 'Streak tracking and weekly goals that actually motivate.',
  },
];

export default function Hero() {
  return (
    <div className={styles.page}>
      {/* Hero Section */}
      <section className={styles.hero}>
        <div className={`container ${styles.heroContainer}`}>
          <div className={styles.heroContent}>
            <div className={styles.textContent}>
              {/* Brand badge */}
              <div className={styles.tagline}>
                <img src={logo} alt="" className={styles.taglineLogo} />
                GoodStraitFit
              </div>

              {/* Headline - emotional, aspirational */}
              <h1 className={styles.headline}>
                Train smarter.<br />
                <span className={styles.headlineAccent}>Get stronger.</span>
              </h1>

              {/* Subheadline - benefit-focused */}
              <p className={styles.subheadline}>
                The workout tracker that gets out of your way.
                Log sets in seconds, track PRs automatically, and
                watch yourself become unstoppable.
              </p>

              {/* Call-to-Action Buttons */}
              <div className={styles.ctaContainer}>
                <Link to="/createUser" className={styles.ctaButton}>
                  Start Free
                  <ChevronRight size={20} />
                </Link>
                <Link to="/login" className={styles.secondaryButton}>
                  Sign In
                </Link>
              </div>

              {/* Social proof hint */}
              <p className={styles.socialProof}>
                No credit card required. Set up in under a minute.
              </p>
            </div>

            <div className={styles.imageContent}>
              <div className={styles.appPreview}>
                <div className={styles.previewPhone}>
                  <div className={styles.previewScreen}>
                    <div className={styles.previewHeader}>
                      <span className={styles.previewTitle}>Today's Workout</span>
                    </div>
                    <div className={styles.previewExercise}>
                      <span className={styles.previewName}>Bench Press</span>
                      <span className={styles.previewSets}>4 x 8 @ 185 lbs</span>
                    </div>
                    <div className={styles.previewExercise}>
                      <span className={styles.previewName}>Incline DB Press</span>
                      <span className={styles.previewSets}>3 x 10 @ 60 lbs</span>
                    </div>
                    <div className={styles.previewExercise}>
                      <span className={styles.previewName}>Cable Flyes</span>
                      <span className={styles.previewSets}>3 x 12 @ 25 lbs</span>
                    </div>
                    <div className={styles.previewButton}>Start Workout</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className={styles.circleDecoration}></div>
        <div className={styles.circleDecoration2}></div>
      </section>

      {/* Features Section */}
      <section className={styles.features}>
        <div className={`container ${styles.featuresContainer}`}>
          <h2 className={styles.featuresTitle}>Everything you need to succeed</h2>
          <div className={styles.featuresGrid}>
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className={styles.featureCard}
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  <div className={styles.featureIcon}>
                    <Icon size={24} />
                  </div>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDescription}>{feature.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA Section */}
      <section className={styles.finalCta}>
        <div className={`container ${styles.finalCtaContainer}`}>
          <h2 className={styles.finalCtaTitle}>Your best workout is waiting.</h2>
          <p className={styles.finalCtaSubtitle}>
            Stop guessing. Start growing.
          </p>
          <Link to="/createUser" className={styles.ctaButton}>
            Get Started Free
            <ChevronRight size={20} />
          </Link>
        </div>
      </section>
    </div>
  );
}
