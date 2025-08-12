# RV Trip Planner

## Overview
The RV Trip Planner is a comprehensive web application designed to help RV enthusiasts plan, organize, and manage their travel adventures. It offers tools for itinerary planning, campground reservations, activity management, budget tracking, weather monitoring, and logistics coordination. The project aims to be the go-to platform for RV travel, providing an all-in-one solution for planning and enjoying road trips, with a vision to enhance the travel experience through intelligent features and user-friendly design.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter
- **State Management**: TanStack Query (React Query)
- **UI Framework**: Radix UI components with shadcn/ui design system
- **Styling**: Tailwind CSS with custom RV-themed color palette
- **Build Tool**: Vite
- **UI/UX Decisions**: Unified design system for consistency across 6 main tabs and sub-tabs, including a forest green theme, consistent typography, responsive grid system, and mobile optimization. All sub-tabs maintain a consistent design with active tabs showing a green background and white text. A modern floating chatbot interface for RV Harvey is available universally. **NEW**: Interactive welcome screen wizard with 5-step onboarding flow that introduces RV Harvey AI capabilities, explains app features, and guides users through their first trip planning experience.

### Backend
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript with ES modules
- **API Pattern**: RESTful API
- **Database ORM**: Drizzle ORM
- **Database**: PostgreSQL (configured for Neon serverless)
- **Session Management**: Express sessions with PostgreSQL store
- **System Design Choices**:
    - Relational database schema with core entities: Trips, Campgrounds, Itinerary Days, Activities, Expenses, Vehicles, Routes.
    - Data flow: Client requests via TanStack Query -> Express routes with Zod validation -> Drizzle ORM database operations -> Data returned to client and cached.
    - AI-powered features: Route discovery, personalized soundtrack system, intelligent campground booking, smart packing list generation, and an AI travel assistant ("RV Harvey").
    - Comprehensive GPS integration and offline map access for real-time tracking and route recording.
    - Multi-vehicle support for maintenance tracking (RV and tow vehicle).
    - Unified tab structure: Dashboard, Plan (Itinerary, Campgrounds, Routes, Optimizer, Packing List, Auto-Booking), Drive (Interactive Map, Road Soundtrack, My Rig, GPS Navigation), Explore (Activities, Weather, Travel Log), Budget, Community.

### Technical Implementations
- **Data Storage**: PostgreSQL with Drizzle ORM, schema in `/shared/schema.ts`, Drizzle Kit for migrations, Neon serverless for cloud.
- **Form Handling**: React Hook Form with Zod validation.
- **Notifications**: Toast notifications for user feedback.
- **Deployment**: Vite for frontend, ESBuild for backend.

## External Dependencies
- **@neondatabase/serverless**: Neon PostgreSQL driver.
- **drizzle-orm**: Type-safe ORM.
- **@tanstack/react-query**: Server state management.
- **@radix-ui/***: Headless UI components.
- **wouter**: Routing library.
- **zod**: Runtime type validation.
- **OpenAI API**: For AI-powered features (RV Harvey, route discovery, personalized soundtracks).
- **Google Maps Platform**: Advanced RV route planning, place discovery, geocoding, and autocomplete.
- **Google Cloud Text-to-Speech**: For professional-quality voice synthesis for RV Harvey.
- **Atlas Obscura API**: For unique roadside attractions and hidden gems discovery.
- **Recreation.gov API**: For campground availability checking and automatic booking.
- **National Weather Service API**: For live weather data and RV-specific alerts.
- **EXIFR library**: For extracting GPS coordinates and metadata from smartphone photos.