'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { FiInfo, FiMapPin, FiClock, FiPhone, FiCheckCircle } from 'react-icons/fi';
import styles from './page.module.css';

const TIMELINE_MILESTONES = [
  {
    year: '1955',
    title: 'Founding of Yamaha Motor',
    desc: 'Genichi Kawakami founded Yamaha Motor Co. in Hamamatsu, Japan, debuting the iconic YA-1 "Red Dragonfly" with immediate race-winning performance.'
  },
  {
    year: '1961',
    title: 'World Grand Prix Debut',
    desc: 'Yamaha entered the World Grand Prix championship series, committing permanently to race-bred engineering that filters down into street motorcycles.'
  },
  {
    year: '1985',
    title: 'Arrival in India',
    desc: 'Yamaha revolutionized the Indian market with legendary performance 2-wheelers including the RD350 and RX100, forever cementing cult heritage.'
  },
  {
    year: '2008',
    title: 'The YZF-R15 Revolution',
    desc: 'Launched India’s first liquid-cooled, Deltabox-frame supersport, democratizing track-level dynamics and setting a benchmark for sports motorcycling.'
  },
  {
    year: '2024',
    title: 'Blue Square Showroom Era',
    desc: 'State-of-the-art experiential dealership architecture providing transparent digital consultation, genuine parts support, and rider community spaces.'
  }
];

const SHOWROOM_FACILITIES = [
  {
    title: 'Blue Square Display Arena',
    desc: 'An immersive customer environment featuring the full line-up of Yamaha R-Series, MT Series, and Maxi-Sports scooters under calibrated theatrical lighting.',
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80',
    tags: ['Full Lineup', 'Interactive Touchscreens', 'Aero Staging']
  },
  {
    title: '8-Bay Express Workshop',
    desc: 'Modern computerized service bays staffed by factory-certified Yamaha technicians using specialized diagnostic tools and hydraulic bike lifts.',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80',
    tags: ['Certified Master Techs', 'Hydraulic Lifts', 'Express Turnaround']
  },
  {
    title: 'Genuine Parts & Yamalube Vault',
    desc: '100% manufacturer-authentic replacement components, performance Yamalube fluids, and OEM consumables with tamper-proof QR verification.',
    image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80',
    tags: ['100% OEM Authenticity', 'Yamalube Fluids', 'Instant Availability']
  },
  {
    title: 'Safety Gear & Apparel Studio',
    desc: 'Curated riding safety equipment including DOT/ECE certified helmets, riding jackets, gloves, and official Yamaha Racing merchandise.',
    image: 'https://images.unsplash.com/photo-1571188654249-7a9dc197eb23?auto=format&fit=crop&w=800&q=80',
    tags: ['ECE / DOT Helmets', 'Yamaha Apparel', 'Ergonomic Sizing']
  },
  {
    title: 'Diagnostic & Tuning Center',
    desc: 'Advanced electronic fuel injection (FI) scanning, battery health testing, and precise wheel balancing for optimum riding dynamics.',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80',
    tags: ['OBD-II FI Scan', 'Laser Wheel Alignment', 'Battery Health']
  },
  {
    title: 'Premium Customer Lounge',
    desc: 'High-comfort air-conditioned lounge with direct view of the workshop floor, high-speed Wi-Fi, refreshments, and live vehicle job status screens.',
    image: 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=800&q=80',
    tags: ['Live Bay View', 'Complimentary WiFi', 'Coffee & Refreshments']
  }
];

export default function AboutView() {
  useLenis();
  const [modalOpen, setModalOpen] = useState(false);

  return (
    <main className={styles.aboutMain}>
      <CustomCursor />
      <Navbar onOpenTestRide={() => setModalOpen(true)} />

      {/* Hero Header */}
      <PageHeroHeader
        badgeText="Yamaha Heritage & Philosophy"
        title="The Spirit of Kando"
        subtitle="Kando expresses the Japanese concept of simultaneous deep satisfaction and excitement felt when encountering exceptional engineering."
        badgeColor="#233BFF"
      />

      {/* Dealership Profile Verification Notice */}
      <div className={styles.noticeContainer}>
        <div className={styles.noticeBox} role="region" aria-label="Dealership Profile Notice">
          <FiInfo size={22} className={styles.noticeIcon} />
          <div>
            <strong className={styles.noticeTitle}>
              Dealership Profile Notice
            </strong>
            This is a demo preview of the digital showroom for <strong>{SHOWROOM_DETAILS.name}</strong>, owned by {SHOWROOM_DETAILS.ownerName}. Vehicle prices, offers and sample content shown are illustrative and subject to showroom confirmation.
          </div>
        </div>
      </div>

      {/* Heritage Narrative */}
      <section className={styles.sectionWrapper}>
        <div className={styles.twoColGrid}>
          <div className={styles.narrativeText}>
            <span className={styles.sectionTag}>
              Yamaha Motor Heritage
            </span>
            <h2 className={styles.sectionTitleWhite}>
              Engineering Built on Motorsport DNA
            </h2>
            <p>
              Founded in 1955 by Genichi Kawakami, Yamaha Motor Company established its identity through racing competition, precision metallurgy, and human-centric engineering. From early Grand Prix milestones to modern production motorcycles, performance remains at the core of the brand.
            </p>
            <p>
              In the Indian market, Yamaha has introduced pioneering technologies including Variable Valve Actuation (VVA), Assist & Slipper Clutches, Traction Control Systems, and Hybrid scooter powertrains—bringing track-tested responsiveness to daily riders.
            </p>
          </div>

          <div className={styles.imageFrame}>
            <img
              src="https://images.unsplash.com/photo-1514760263916-4ac83991b2e6?auto=format&fit=crop&w=1000&q=85"
              alt="Yamaha Racing Heritage"
              className={styles.coverImage}
              loading="lazy"
            />
          </div>
        </div>
      </section>

      {/* Showroom Milestones Timeline */}
      <section className={styles.sectionWrapperAlt}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionTag}>Historical Timeline</span>
            <h2 className={styles.sectionTitleWhite}>Seven Decades of Precision & Passion</h2>
            <p className={styles.sectionSubtitle}>
              From our first Grand Prix victory to setting high benchmarks on Indian streets, the spirit of motorsport engineering guides every milestone.
            </p>
          </div>

          <div className={styles.timelineGrid}>
            {TIMELINE_MILESTONES.map((milestone) => (
              <div key={milestone.year} className={styles.timelineCard}>
                <span className={styles.timelineYear}>{milestone.year}</span>
                <h3 className={styles.timelineHeading}>{milestone.title}</h3>
                <p className={styles.timelineDesc}>{milestone.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Showroom Facilities & Dealer Details */}
      <section className={styles.sectionWrapper}>
        <div className={styles.sectionHeaderCenter}>
          <span className={styles.sectionTag}>Showroom Infrastructure</span>
          <h2 className={styles.sectionTitleWhite}>World-Class Dealership Facilities</h2>
          <p className={styles.sectionSubtitle}>
            Engineered to Yamaha’s global Blue Square retail standards, offering riders an elevated sales, service, and ownership experience under one roof.
          </p>
        </div>

        <div className={styles.facilityGrid}>
          {SHOWROOM_FACILITIES.map((facility) => (
            <div key={facility.title} className={styles.facilityCard}>
              <div className={styles.facilityImageWrapper}>
                <img
                  src={facility.image}
                  alt={facility.title}
                  className={styles.coverImage}
                  loading="lazy"
                />
              </div>
              <div className={styles.facilityCardBody}>
                <h3 className={styles.facilityCardHeading}>{facility.title}</h3>
                <p className={styles.facilityCardDesc}>{facility.desc}</p>
                <div className={styles.facilityBadgeRow}>
                  {facility.tags.map((tag) => (
                    <span key={tag} className={styles.facilityBadge}>
                      <FiCheckCircle size={11} /> {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Pillars Grid */}
      <section className={styles.sectionWrapperAlt}>
        <div className={styles.sectionInner}>
          <div className={styles.sectionHeaderCenter}>
            <span className={styles.sectionTag}>Core Philosophy</span>
            <h2 className={styles.sectionTitleWhite}>Core Brand Pillars</h2>
            <p className={styles.sectionSubtitle}>
              Every machine delivered and serviced at our showroom reflects Yamaha’s core commitments.
            </p>
          </div>

          <div className={styles.pillarsGrid}>
            <div className={styles.pillarCard}>
              <h3 className={styles.pillarTitle}>Revs Your Heart</h3>
              <p className={styles.pillarDesc}>
                Delivering responsive performance, ergonomic handling, and emotional connection across every model in the lineup.
              </p>
            </div>

            <div className={styles.pillarCard}>
              <h3 className={styles.pillarTitle}>Technological Innovation</h3>
              <p className={styles.pillarDesc}>
                Advancing efficient mobility through Variable Valve Actuation (VVA), smart micro-hybrid electronics, and electric powertrains.
              </p>
            </div>

            <div className={styles.pillarCard}>
              <h3 className={styles.pillarTitle}>Ownership Integrity</h3>
              <p className={styles.pillarDesc}>
                Commitment to standard service procedures, quality replacement parts sourcing, and transparent customer assistance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Showroom Verification & Information Section */}
      <section className={styles.sectionWrapper}>
        <div className={styles.sectionHeaderCenter}>
          <span className={styles.sectionTag}>
            Dealership Information
          </span>
          <h2 className={styles.sectionTitleWhite}>
            Showroom Details
          </h2>
          <p className={styles.sectionSubtitle}>
            Business details, location, and contact information.
          </p>
        </div>

        <div className={styles.showroomInfoBox}>
          <div>
            <div className={styles.infoItemIcon}>
              <FiMapPin size={18} /> Showroom Facility
            </div>
            <p className={styles.infoItemTitle}>
              {SHOWROOM_DETAILS.name}
            </p>
            <p className={styles.infoItemDesc}>
              {SHOWROOM_DETAILS.displayAddress}
            </p>
          </div>

          <div>
            <div className={styles.infoItemIcon}>
              <FiClock size={18} /> Visiting Hours
            </div>
            <p className={styles.infoItemTitle}>
              Showroom & Service Hours
            </p>
            <p className={styles.infoItemDesc}>
              {SHOWROOM_DETAILS.displayHoursWeekday}
            </p>
          </div>

          <div>
            <div className={styles.infoItemIcon}>
              <FiPhone size={18} /> Contact Channel
            </div>
            <p className={styles.infoItemTitle}>
              Showroom Inquiries
            </p>
            <p className={styles.infoItemDesc}>
              {SHOWROOM_DETAILS.displayPhone}
            </p>
          </div>
        </div>
      </section>

      <Footer />
      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} />
    </main>
  );
}
