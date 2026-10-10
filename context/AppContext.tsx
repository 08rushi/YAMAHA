'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  UserProfile,
  Inquiry,
  FinancialMetric,
  CustomerStats,
  ServiceJobCard,
  SparePart,
  BlogPost,
  Review,
  FestivalOffer,
  INITIAL_USER_PROFILES,
  INITIAL_INQUIRIES,
  INITIAL_FINANCIALS,
  INITIAL_CUSTOMER_STATS,
  INITIAL_JOB_CARDS,
  INITIAL_SPARE_PARTS,
  INITIAL_BLOGS,
  INITIAL_REVIEWS,
  INITIAL_FESTIVAL_OFFERS
} from '@/utils/dataStore';

interface AppContextType {
  currentUser: UserProfile | null;
  loginAsRole: (role: 'owner' | 'user') => void;
  logout: () => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  
  inquiries: Inquiry[];
  addInquiry: (newInq: Omit<Inquiry, 'id' | 'date' | 'month' | 'year' | 'status'>) => void;
  updateInquiryStatus: (id: string, status: Inquiry['status']) => void;
  
  financials: FinancialMetric;
  customerStats: CustomerStats;
  
  jobCards: ServiceJobCard[];
  updateJobCardStage: (id: string, stage: ServiceJobCard['currentStage']) => void;
  
  spareParts: SparePart[];
  updateSparePartStock: (id: string, newQuantity: number) => void;
  requestSparePartQuote: (partName: string, customerPhone: string) => void;
  
  blogs: BlogPost[];
  addBlog: (newBlog: Omit<BlogPost, 'id' | 'publishDate' | 'likes'>) => void;
  likeBlog: (id: string) => void;
  
  reviews: Review[];
  addReview: (newRev: Omit<Review, 'id' | 'date' | 'verified'>) => void;
  
  festivalOffers: FestivalOffer[];
  activeOffer: FestivalOffer | null;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Default to Customer role on initial load for instant viewing, or null if unauthenticated
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(INITIAL_USER_PROFILES.user);
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  
  const [inquiries, setInquiries] = useState<Inquiry[]>(INITIAL_INQUIRIES);
  const [financials, setFinancials] = useState<FinancialMetric>(INITIAL_FINANCIALS);
  const [customerStats, setCustomerStats] = useState<CustomerStats>(INITIAL_CUSTOMER_STATS);
  const [jobCards, setJobCards] = useState<ServiceJobCard[]>(INITIAL_JOB_CARDS);
  const [spareParts, setSpareParts] = useState<SparePart[]>(INITIAL_SPARE_PARTS);
  const [blogs, setBlogs] = useState<BlogPost[]>(INITIAL_BLOGS);
  const [reviews, setReviews] = useState<Review[]>(INITIAL_REVIEWS);
  const [festivalOffers] = useState<FestivalOffer[]>(INITIAL_FESTIVAL_OFFERS);

  // Active Festival Offer
  const activeOffer = festivalOffers.find(f => f.active) || null;

  const loginAsRole = (role: 'owner' | 'user') => {
    setCurrentUser(INITIAL_USER_PROFILES[role]);
    setAuthModalOpen(false);
  };

  const logout = () => {
    setCurrentUser(null);
  };

  const addInquiry = (newInq: Omit<Inquiry, 'id' | 'date' | 'month' | 'year' | 'status'>) => {
    const today = new Date();
    const created: Inquiry = {
      ...newInq,
      id: `inq-${Date.now()}`,
      date: today.toISOString().split('T')[0],
      month: 'Aug',
      year: 2026,
      status: 'New'
    };
    setInquiries(prev => [created, ...prev]);

    // Update customer stats & financial estimates on inquiry
    setCustomerStats(prev => ({
      ...prev,
      totalCustomers: prev.totalCustomers + 1,
      newCustomersThisMonth: prev.newCustomersThisMonth + 1
    }));
  };

  const updateInquiryStatus = (id: string, status: Inquiry['status']) => {
    setInquiries(prev => prev.map(inq => inq.id === id ? { ...inq, status } : inq));
  };

  const updateJobCardStage = (id: string, stage: ServiceJobCard['currentStage']) => {
    const stageMap: Record<ServiceJobCard['currentStage'], number> = {
      'Received': 15,
      'Inspection': 35,
      'Work In Progress': 65,
      'Washing & Detailing': 85,
      'Ready for Pickup': 95,
      'Delivered': 100
    };
    setJobCards(prev => prev.map(card => card.id === id ? {
      ...card,
      currentStage: stage,
      stageProgress: stageMap[stage]
    } : card));
  };

  const updateSparePartStock = (id: string, newQuantity: number) => {
    setSpareParts(prev => prev.map(part => {
      if (part.id === id) {
        const stockStatus = newQuantity > 10 ? 'In Stock' : newQuantity > 0 ? 'Low Stock' : 'Pre-Order Only';
        return { ...part, stockQuantity: newQuantity, stockStatus };
      }
      return part;
    }));
  };

  const requestSparePartQuote = (partName: string, customerPhone: string) => {
    addInquiry({
      customerName: currentUser ? currentUser.name : 'Customer Guest',
      customerPhone: customerPhone || '+91 99000 11223',
      type: 'Spare Parts',
      itemRequested: partName,
      notes: 'Parts availability check & quote request from spares catalog.'
    });
  };

  const addBlog = (newBlog: Omit<BlogPost, 'id' | 'publishDate' | 'likes'>) => {
    const created: BlogPost = {
      ...newBlog,
      id: `blog-${Date.now()}`,
      publishDate: 'Aug 12, 2026',
      likes: 1
    };
    setBlogs(prev => [created, ...prev]);
  };

  const likeBlog = (id: string) => {
    setBlogs(prev => prev.map(b => b.id === id ? { ...b, likes: b.likes + 1 } : b));
  };

  const addReview = (newRev: Omit<Review, 'id' | 'date' | 'verified'>) => {
    const created: Review = {
      ...newRev,
      id: `rev-${Date.now()}`,
      date: 'Aug 12, 2026',
      verified: true
    };
    setReviews(prev => [created, ...prev]);

    // Recalculate customer satisfaction stats
    if (newRev.rating >= 4) {
      setCustomerStats(prev => ({
        ...prev,
        happyCustomersCount: prev.happyCustomersCount + 1,
        satisfactionRate: Math.round(((prev.happyCustomersCount + 1) / (prev.totalCustomers + 1)) * 100)
      }));
    } else {
      setCustomerStats(prev => ({
        ...prev,
        dissatisfiedCustomersCount: prev.dissatisfiedCustomersCount + 1
      }));
    }
  };

  return (
    <AppContext.Provider
      value={{
        currentUser,
        loginAsRole,
        logout,
        authModalOpen,
        setAuthModalOpen,
        inquiries,
        addInquiry,
        updateInquiryStatus,
        financials,
        customerStats,
        jobCards,
        updateJobCardStage,
        spareParts,
        updateSparePartStock,
        requestSparePartQuote,
        blogs,
        addBlog,
        likeBlog,
        reviews,
        addReview,
        festivalOffers,
        activeOffer
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
