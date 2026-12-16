'use client';

import React, { useState } from 'react';
import { Navbar } from '@/layouts/Navbar';
import { Footer } from '@/layouts/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { PageHeroHeader } from '@/components/ui/PageHeroHeader';
import { SHOWROOM_DETAILS } from '@/utils/showroomData';
import { Modal } from '@/components/ui/Modal';
import { useLenis } from '@/hooks/useLenis';
import { FiInfo, FiMapPin, FiClock, FiPhone } from 'react-icons/fi';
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
    title: 'Motorcycles and scooters',
    desc: 'Ask the showroom which models are available to view.',
    image: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Workshop service',
    desc: 'Contact the service desk for available appointments and turnaround times.',
    image: 'https://images.unsplash.com/photo-1619642751034-765dfdf7c58e?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Spare parts and lubricants',
    desc: 'Ask the parts counter to confirm compatibility, availability, and pricing.',
    image: 'https://images.unsplash.com/photo-1486006920555-c77dce18193b?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Riding gear and accessories',
    desc: 'Check current stock, sizing, and product certifications with the showroom.',
    image: 'https://images.unsplash.com/photo-1571188654249-7a9dc197eb23?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Vehicle diagnostics',
    desc: 'Ask the service desk which checks are available for your model.',
    image: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?auto=format&fit=crop&w=800&q=80',
  },
  {
    title: 'Planning your visit',
    desc: 'Contact the showroom for waiting arrangements and visitor facilities.',
    image: 'https://images.unsplash.com/photo-1517502884422-41eaead166d4?auto=format&fit=crop&w=800&q=80',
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
          <h2 className={styles.sectionTitleWhite}>Showroom enquiries</h2>
          <p className={styles.sectionSubtitle}>
            Photos are illustrative. Contact the showroom to confirm available services and facilities.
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
