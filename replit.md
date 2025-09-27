# Overview

FinAI is an intelligent financial analysis and automation platform that serves as both an investment research assistant for individuals/teams and a financial automation solution for small-to-medium enterprises. The platform combines AI-powered financial report analysis, real-time market data integration, automated reconciliation, and comprehensive news monitoring to provide actionable financial insights and streamline financial workflows.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
- **Framework**: React with TypeScript using Vite as the build tool
- **UI Framework**: Shadcn/ui components built on Radix UI primitives for enterprise-grade accessibility and design consistency
- **Styling**: Tailwind CSS with a custom design system featuring a professional dark theme optimized for financial data visualization
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack Query (React Query) for server state management with optimistic updates and caching
- **Authentication**: Session-based authentication integrated with Replit's OAuth system

## Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **API Design**: RESTful endpoints with comprehensive error handling and request logging
- **File Processing**: Multer for file uploads with support for PDF, Excel, and CSV formats
- **Document Parsing**: PDF-parse for financial report extraction and xlsx for spreadsheet processing
- **Development**: Hot reload with Vite integration for seamless development experience

## Data Storage Solutions
- **Primary Database**: PostgreSQL hosted on Neon with connection pooling
- **ORM**: Drizzle with type-safe schema definitions and migrations
- **Session Storage**: PostgreSQL-backed session store for authentication persistence
- **File Storage**: Local upload directory with configurable size limits (50MB)

## Authentication and Authorization
- **Provider**: Replit OAuth integration with OpenID Connect
- **Session Management**: Express-session with PostgreSQL store and configurable TTL
- **User Management**: Comprehensive user profiles supporting both individual and enterprise account types
- **API Security**: Session-based authentication with credential inclusion for API requests

## External Dependencies

### AI and Analysis Services
- **Primary AI**: DeepSeek API (OpenAI-compatible) for financial report analysis, risk assessment, and automated reconciliation
- **Analysis Capabilities**: Financial metrics extraction, risk scoring, investment recommendations, and automated summaries

### Market Data Integration
- **Provider**: Alpha Vantage API for real-time stock quotes, historical data, technical indicators, and company overviews
- **Coverage**: Stock quotes, time series data, technical analysis, symbol search, and market overview functionality
- **Fallback**: Graceful degradation when API keys are not configured

### News and Information
- **Provider**: News API for financial news aggregation across multiple categories
- **Features**: Company-specific news, market updates, cryptocurrency news, economic indicators, and sentiment analysis
- **Content Types**: Headlines, full articles, source attribution, and publication timestamps

### Payment Processing
- **Provider**: Stripe for subscription management and billing
- **Features**: Multiple subscription tiers (Basic, Professional, Enterprise), usage tracking, billing history, and automated invoicing
- **Integration**: Webhook handling for subscription status updates and payment processing

### Development and Deployment
- **Platform**: Replit-optimized development environment with integrated debugging and deployment tools
- **Monitoring**: Runtime error tracking with Replit's error modal plugin
- **Development Tools**: Cartographer and dev banner plugins for enhanced development experience

## Key Architectural Decisions

### Monorepo Structure
- **Rationale**: Simplified deployment and shared type definitions between frontend and backend
- **Implementation**: Shared schema definitions in `/shared` directory with path mapping for clean imports
- **Benefits**: Type safety across the full stack and reduced API contract mismatches

### File Processing Pipeline
- **Approach**: Multi-format support with AI-powered content extraction and analysis
- **Processing**: Server-side document parsing with queued AI analysis for scalability
- **Storage**: Metadata persistence with optional file retention for audit trails

### Subscription and Usage Model
- **Architecture**: Tiered SaaS model with usage tracking and quota enforcement
- **Implementation**: Database-backed usage monitoring with real-time quota checking
- **Scalability**: Designed for enterprise deployment with multi-tenant capabilities

### Real-time Data Strategy
- **Market Data**: Configurable refresh intervals with client-side caching
- **News Integration**: Periodic fetching with duplicate detection and relevance scoring
- **User Experience**: Optimistic updates with background synchronization for responsive interactions