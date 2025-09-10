# Architecture Documentation

## System Overview

The Personal Finance Management App is built using a modern microservices architecture with a FastAPI backend and React frontend. The system integrates with Plaid for financial data, implements a referral system, and uses AI for financial insights.

## High-Level Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React SPA     │    │   FastAPI       │    │   External      │
│   (Frontend)    │◄──►│   (Backend)     │◄──►│   Services      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   PostgreSQL    │
                       │   (Database)    │
                       └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │     Redis       │
                       │   (Cache)       │
                       └─────────────────┘
```

## Backend Architecture

### Core Components

#### 1. API Layer (`app/api/`)
- **Authentication API**: User registration, login, JWT token management
- **Financial API**: Plaid integration, account management, transactions
- **Referral API**: Referral system, reward tracking, statistics
- **AI Insights API**: Spending analysis, financial advice, anomaly detection

#### 2. Core Services (`app/core/`)
- **Configuration**: Environment variables, settings management
- **Security**: JWT tokens, password hashing, data encryption
- **Database**: SQLAlchemy ORM, connection management

#### 3. Data Models (`app/models/`)
- **User Model**: User accounts, authentication, referral tracking
- **Financial Models**: Accounts, transactions, balances
- **Referral Models**: Rewards, referral history

#### 4. Business Logic (`app/services/`)
- **Plaid Service**: Financial institution integration
- **Referral Service**: Referral system logic
- **AI Service**: Financial insights and analysis

### Security Architecture

#### Authentication & Authorization
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Client    │    │   FastAPI   │    │  Database   │
│             │    │             │    │             │
│ 1. Login    │───►│ 2. Validate │───►│ 3. Check    │
│             │    │ credentials │    │ user data   │
│             │◄───│ 4. Generate │◄───│ 5. Return   │
│ 6. Store    │    │ JWT token   │    │ user info   │
│ JWT token   │    │             │    │             │
└─────────────┘    └─────────────┘    └─────────────┘
```

#### Data Encryption
- **Sensitive Data**: Account numbers, routing numbers encrypted with Fernet
- **Passwords**: Bcrypt hashing with salt rounds
- **API Keys**: Environment variables, not stored in code
- **JWT Tokens**: Signed with secret key, short expiration

### Database Design

#### Entity Relationship Diagram
```
User (1) ──── (N) Account
  │
  │ (1)
  │
  └─── (N) Transaction

User (1) ──── (N) ReferralReward
  │
  │ (1)
  │
  └─── (N) ReferralReward (as referrer)

Account (1) ──── (N) AccountBalance
Account (1) ──── (N) Transaction
```

#### Key Tables
- **users**: User accounts, referral codes, credits
- **accounts**: Connected financial accounts via Plaid
- **transactions**: Financial transactions with categorization
- **account_balances**: Current and historical balances
- **referral_rewards**: Referral system rewards and tracking

## Frontend Architecture

### Component Structure
```
src/
├── components/
│   ├── ui/              # Reusable UI components
│   ├── layout/          # Layout components
│   └── ai/              # AI-powered components
├── pages/               # Page components
├── contexts/            # React contexts
├── services/            # API services
└── utils/               # Utility functions
```

### State Management
- **React Context**: Authentication state, user data
- **React Query**: Server state, caching, synchronization
- **Local State**: Component-level state with useState/useReducer

### Routing
- **React Router**: Client-side routing
- **Protected Routes**: Authentication-based access control
- **Public Routes**: Login, signup, landing pages

## AI Integration Architecture

### AI Service Components
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Transaction   │    │   AI Service    │    │   OpenAI API    │
│   Data          │───►│                 │◄──►│   (Optional)    │
└─────────────────┘    │ • Analysis      │    └─────────────────┘
                       │ • Categorization│
                       │ • Anomaly Det.  │
                       │ • Advice Gen.   │
                       └─────────────────┘
```

### AI Features
1. **Spending Analysis**: Pattern recognition, category analysis
2. **Transaction Categorization**: Automatic categorization using ML
3. **Anomaly Detection**: Unusual spending pattern detection
4. **Financial Advice**: Personalized recommendations
5. **Predictive Analytics**: Future spending predictions

## Plaid Integration

### Integration Flow
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Frontend  │    │   Backend   │    │    Plaid    │
│             │    │             │    │             │
│ 1. Request  │───►│ 2. Create   │───►│ 3. Generate │
│ link token  │    │ link token  │    │ link token  │
│             │◄───│ 4. Return   │◄───│ 5. Return   │
│ 5. Open     │    │ token       │    │ token       │
│ Plaid Link  │    │             │    │             │
│             │    │             │    │             │
│ 6. User     │───►│ 7. Exchange │───►│ 8. Exchange │
│ connects    │    │ public token│    │ public token│
│ account     │    │             │    │             │
│             │◄───│ 9. Store    │◄───│ 10. Return  │
│ 10. Success │    │ access token│    │ access token│
└─────────────┘    └─────────────┘    └─────────────┘
```

### Data Flow
1. **Link Token Creation**: Secure token for Plaid Link initialization
2. **Account Connection**: User connects accounts via Plaid Link
3. **Data Synchronization**: Regular sync of account and transaction data
4. **Real-time Updates**: Webhook-based updates for real-time data

## Referral System Architecture

### Referral Flow
```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Referrer  │    │   System    │    │   Referee   │
│             │    │             │    │             │
│ 1. Share    │───►│ 2. Track    │    │ 3. Click    │
│ link        │    │ referral    │◄───│ link        │
│             │    │             │    │             │
│             │    │ 4. Monitor  │    │ 5. Sign up  │
│             │    │ signup      │◄───│ with code   │
│             │    │             │    │             │
│ 6. Earn     │◄───│ 7. Process  │    │ 8. Complete │
│ rewards     │    │ rewards     │◄───│ transaction │
└─────────────┘    └─────────────┘    └─────────────┘
```

### Reward Structure
- **Referrer**: $10 in credits per successful referral
- **Referee**: $5 reward after first transaction
- **Tracking**: Complete referral history and analytics

## Performance Considerations

### Backend Performance
- **Database Indexing**: Optimized queries with proper indexes
- **Caching**: Redis for frequently accessed data
- **Connection Pooling**: Efficient database connections
- **Async Operations**: Non-blocking I/O operations

### Frontend Performance
- **Code Splitting**: Lazy loading of components
- **Bundle Optimization**: Webpack optimization
- **Caching**: React Query for API response caching
- **Image Optimization**: Optimized images and assets

### Scalability
- **Horizontal Scaling**: Stateless backend design
- **Database Scaling**: Read replicas for read-heavy operations
- **CDN**: Static asset delivery via CDN
- **Load Balancing**: Multiple backend instances

## Security Considerations

### Data Protection
- **Encryption at Rest**: Sensitive data encrypted in database
- **Encryption in Transit**: HTTPS for all communications
- **Input Validation**: Comprehensive input sanitization
- **SQL Injection Prevention**: Parameterized queries

### Authentication Security
- **JWT Tokens**: Short-lived tokens with refresh mechanism
- **Password Security**: Bcrypt hashing with salt
- **Rate Limiting**: API rate limiting to prevent abuse
- **CORS**: Proper CORS configuration

### Financial Data Security
- **Plaid Security**: Bank-level security for financial data
- **Token Management**: Secure storage of access tokens
- **Audit Logging**: Comprehensive activity logging
- **Data Minimization**: Only necessary data stored

## Monitoring & Logging

### Application Monitoring
- **Health Checks**: Endpoint health monitoring
- **Performance Metrics**: Response time, throughput
- **Error Tracking**: Comprehensive error logging
- **User Analytics**: Usage patterns and behavior

### Security Monitoring
- **Authentication Logs**: Login attempts and failures
- **API Access Logs**: Request/response logging
- **Anomaly Detection**: Unusual activity detection
- **Audit Trails**: Complete activity audit trails

## Deployment Architecture

### Development Environment
- **Local Development**: Docker Compose for local setup
- **Hot Reloading**: FastAPI and React hot reloading
- **Database Seeding**: Sample data for development

### Production Environment
- **Containerization**: Docker containers for deployment
- **Orchestration**: Kubernetes or Docker Swarm
- **Load Balancing**: Nginx or cloud load balancer
- **Database**: Managed PostgreSQL service
- **Caching**: Managed Redis service

### CI/CD Pipeline
- **Source Control**: Git-based version control
- **Automated Testing**: Unit and integration tests
- **Code Quality**: Linting and code analysis
- **Deployment**: Automated deployment pipeline
- **Monitoring**: Production monitoring and alerting
