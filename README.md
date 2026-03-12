# 🏢 Datacenter Cooling Dashboard

[![React](https://img.shields.io/badge/React-18.2.0-blue?logo=react)](https://reactjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.2.2-blue?logo=typescript)](https://www.typescriptlang.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-Latest-green?logo=fastapi)](https://fastapi.tiangolo.com/)
[![Python](https://img.shields.io/badge/Python-3.8+-green?logo=python)](https://python.org/)
[![Tests](https://img.shields.io/badge/Tests-137%20Passing-brightgreen?logo=vitest)](https://vitest.dev/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

A comprehensive web application for monitoring and managing datacenter cooling systems with real-time sensor data visualization, ML-powered cooling predictions, and intelligent alerts.

![Dashboard Preview](https://via.placeholder.com/800x400/1e40af/ffffff?text=Datacenter+Cooling+Dashboard)

## 🎨 UI Design & Features

### Dashboard Overview
The dashboard provides a clean, modern interface with real-time monitoring capabilities:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Datacenter Cooling Dashboard                 │
│  🟢 API Connected    Auto-refresh: ON    Next refresh: 25s     │
│                                                                 │
│  📊 Avg Temp: 25.2°C    💧 Avg Humidity: 62%    ⚡ Total: 20kW │
└─────────────────────────────────────────────────────────────────┘

┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐
│  ROI_A  │ │  ROI_B  │ │  ROI_C  │ │  ROI_D  │
│ 🌡️ 25.5°C │ │ 🌡️ 24.8°C │ │ 🌡️ 26.1°C │ │ 🌡️ 25.0°C │
│ 💧 60%   │ │ 💧 65%   │ │ 💧 58%   │ │ 💧 62%   │
│ ⚡ 5000W │ │ ⚡ 5200W │ │ ⚡ 4800W │ │ ⚡ 5000W │
│ ❄️ 22°C  │ │ ❄️ 22°C  │ │ ❄️ 23°C  │ │ ❄️ 22°C  │
│ ✅ Normal│ │ ⚠️ Alert │ │ ✅ Normal│ │ ✅ Normal│
│[Predict] │ │[Predict] │ │[Predict] │ │[Predict] │
└─────────┘ └─────────┘ └─────────┘ └─────────┘

┌─────────────────────────────────────────────────────────────────┐
│                    Submit Sensor Reading                        │
│                                                                 │
│  Region: [ROI_A ▼]                                             │
│  Temperature (°C): [25.5        ]                             │
│  Humidity (%):     [60          ]                             │
│  Power (W):        [5000        ]                             │
│  Setpoint (°C):    [22          ]                             │
│                                                                 │
│                    [Submit Reading]                             │
└─────────────────────────────────────────────────────────────────┘
```

### Key UI Components

#### 🏠 **Header Section**
- **System Status**: Real-time API connection indicator
- **Auto-Refresh Controls**: Toggle and countdown timer
- **Aggregate Metrics**: System-wide temperature, humidity, and power stats
- **Responsive Design**: Adapts to mobile and desktop screens

#### 📊 **Region Cards**
- **Real-time Data**: Temperature, humidity, power consumption, cooling setpoint
- **Visual Indicators**: Color-coded status (green=normal, yellow=warning, red=critical)
- **Alert System**: Instant notifications for threshold violations
- **Prediction Buttons**: One-click ML cooling recommendations
- **Last Updated**: Timestamp showing data freshness

#### 📝 **Data Entry Form**
- **Region Selection**: Dropdown for all 4 datacenter zones
- **Validated Inputs**: Real-time validation with error messages
- **Smart Placeholders**: Helpful input examples
- **Submit Feedback**: Success/error notifications
- **Auto-clear**: Form resets after successful submission

#### 🔔 **Notification System**
- **Toast Messages**: Non-intrusive success/error notifications
- **Alert Badges**: Visual indicators on region cards
- **Status Updates**: Real-time connection and operation feedback

### Color Scheme & Styling

```css
/* Primary Colors */
🔵 Blue (#1e40af)    - Primary actions, headers
🟢 Green (#10b981)   - Success states, normal status
🟡 Yellow (#f59e0b)  - Warnings, attention needed
🔴 Red (#ef4444)     - Errors, critical alerts
⚪ Gray (#6b7280)    - Secondary text, borders

/* Background */
🌫️ Light Gray (#f3f4f6) - Page background
⚪ White (#ffffff)       - Card backgrounds
```

### Responsive Breakpoints

- **Desktop (≥1024px)**: 4-column grid layout
- **Tablet (768px-1023px)**: 2-column grid layout  
- **Mobile (<768px)**: Single column, stacked layout

### Interactive Elements

- **Hover Effects**: Subtle animations on buttons and cards
- **Focus States**: Clear keyboard navigation indicators
- **Loading States**: Spinners and disabled states during operations
- **Smooth Transitions**: CSS animations for state changes

## 🚀 Features

### 📊 **Real-time Monitoring**
```
🌡️ Temperature Tracking    💧 Humidity Monitoring    ⚡ Power Consumption
   ┌─────────────┐           ┌─────────────┐           ┌─────────────┐
   │    25.5°C   │           │     60%     │           │   5000W     │
   │  ▲ +0.3°C   │           │  ▼ -2%      │           │  ▲ +200W    │
   └─────────────┘           └─────────────┘           └─────────────┘
```

### 🤖 **ML-Powered Predictions**
```
Input: Temperature, Humidity, Power → 🧠 ML Model → Output: Cooling Action

┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Sensor Data   │ ➤  │  ML Predictor   │ ➤  │ Cooling Action  │
│ • Temp: 28.5°C  │    │ • Confidence    │    │ • Increase      │
│ • Humidity: 75% │    │ • Algorithm     │    │ • Decrease      │
│ • Power: 6000W  │    │ • Threshold     │    │ • Maintain      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 🔔 **Smart Alert System**
```
🟢 Normal (≤30°C, ≤70%)    🟡 Warning (>30°C, >70%)    🔴 Critical (>35°C, >80%)
   ┌─────────────┐           ┌─────────────┐              ┌─────────────┐
   │ ✅ All Good │           │ ⚠️  Alert   │              │ 🚨 Critical │
   │   ROI_A     │           │   ROI_B     │              │   ROI_C     │
   └─────────────┘           └─────────────┘              └─────────────┘
```

### 📱 **Responsive Design**
```
Desktop (≥1024px)         Tablet (768-1023px)       Mobile (<768px)
┌─┬─┬─┬─┐                ┌─┬─┐                      ┌─┐
│A│B│C│D│                │A│B│                      │A│
└─┴─┴─┴─┘                ├─┼─┤                      ├─┤
                         │C│D│                      │B│
                         └─┴─┘                      ├─┤
                                                    │C│
                                                    ├─┤
                                                    │D│
                                                    └─┘
```

### ⚡ **Performance Features**
- **Auto-Refresh**: Configurable 30-second intervals with manual override
- **Data Persistence**: Local storage with automatic pruning (1000 points/region)
- **Error Recovery**: Automatic retry mechanisms and graceful degradation
- **Optimized Builds**: Code splitting and lazy loading for fast performance

## 🛠️ Technology Stack

### Frontend Stack
```
┌─────────────────────────────────────────────────────────────┐
│                     Frontend Architecture                   │
├─────────────────────────────────────────────────────────────┤
│  🎨 UI Layer                                               │
│  ├── React 18 + TypeScript                                │
│  ├── Tailwind CSS (Responsive Design)                     │
│  └── React Hot Toast (Notifications)                      │
│                                                            │
│  🔧 State Management                                       │
│  ├── Custom Hooks (useSensorData, useAutoRefresh)         │
│  ├── React Context (Global State)                         │
│  └── Local Storage (Data Persistence)                     │
│                                                            │
│  🌐 API Layer                                             │
│  ├── Axios (HTTP Client)                                  │
│  ├── Error Handling & Retry Logic                         │
│  └── Request/Response Validation                          │
│                                                            │
│  ⚡ Build Tools                                           │
│  ├── Vite (Fast Development & Build)                      │
│  ├── TypeScript (Type Safety)                             │
│  └── ESLint + Prettier (Code Quality)                     │
└─────────────────────────────────────────────────────────────┘
```

### Backend Stack
```
┌─────────────────────────────────────────────────────────────┐
│                     Backend Architecture                    │
├─────────────────────────────────────────────────────────────┤
│  🚀 API Layer                                              │
│  ├── FastAPI (High Performance)                           │
│  ├── Pydantic (Data Validation)                           │
│  └── CORS Middleware (Cross-Origin)                       │
│                                                            │
│  🧠 ML Integration                                         │
│  ├── Scikit-learn (ML Models)                             │
│  ├── Joblib (Model Persistence)                           │
│  └── Prediction Pipeline                                   │
│                                                            │
│  💾 Data Layer (Optional)                                 │
│  ├── InfluxDB (Time Series Database)                      │
│  ├── Data Retention Policies                              │
│  └── Query Optimization                                    │
│                                                            │
│  🔧 Development                                           │
│  ├── Uvicorn (ASGI Server)                                │
│  ├── Python 3.8+ (Modern Features)                       │
│  └── Pytest (Testing Framework)                           │
└─────────────────────────────────────────────────────────────┘
```

### Testing & Quality
```
🧪 Frontend Testing (137 Tests)    🔍 Backend Testing         📊 Code Quality
┌─────────────────────┐            ┌─────────────────┐        ┌─────────────────┐
│ • Unit Tests        │            │ • API Tests     │        │ • TypeScript    │
│ • Component Tests   │            │ • Model Tests   │        │ • ESLint        │
│ • Hook Tests        │            │ • Integration   │        │ • Prettier      │
│ • Integration Tests │            │ • Property Tests│        │ • Git Hooks     │
│ • E2E Scenarios     │            │ • Error Cases   │        │ • CI/CD Ready   │
└─────────────────────┘            └─────────────────┘        └─────────────────┘
```

## 📁 Project Structure

```
datacenter-cooling-dashboard/
├── README.md
├── simple_api_server.py          # Simplified API server (no InfluxDB)
├── src/                          # Original backend with InfluxDB
│   ├── api_server.py
│   ├── ml_predictor.py
│   └── models.py
├── frontend/                     # React TypeScript frontend
│   ├── src/
│   │   ├── components/          # UI components
│   │   │   ├── RegionCard.tsx
│   │   │   └── SensorInputForm.tsx
│   │   ├── hooks/              # Custom React hooks
│   │   │   ├── useSensorData.ts
│   │   │   ├── useCoolingPredictions.ts
│   │   │   └── useAutoRefresh.ts
│   │   ├── services/           # API and storage services
│   │   │   ├── APIService.ts
│   │   │   └── StorageService.ts
│   │   ├── utils/              # Utility functions
│   │   │   ├── validation.ts
│   │   │   ├── calculations.ts
│   │   │   └── alerts.ts
│   │   ├── types/              # TypeScript definitions
│   │   │   └── index.ts
│   │   └── App.tsx             # Main application
│   ├── package.json
│   └── vite.config.ts
└── .kiro/specs/                 # Project specifications
    └── datacenter-cooling-dashboard/
        ├── requirements.md
        ├── design.md
        └── tasks.md
```
## 🚀 Getting Started

### Prerequisites

- **Python 3.8+** with pip
- **Node.js 16+** with npm
- **Git** for cloning the repository

### Installation & Setup

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd datacenter-cooling-dashboard
   ```

2. **Set up environment variables**
   ```bash
   # Copy environment files
   cp .env.example .env
   cp frontend/.env.example frontend/.env
   
   # Edit the .env files with your configuration
   # Backend: Update InfluxDB settings if using full API
   # Frontend: Update API URL if different from localhost:8000
   ```

3. **Set up Python virtual environment**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

4. **Install frontend dependencies**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

### Running the Application

#### Option 1: Simple API Server (Recommended for Testing)

1. **Start the backend API server**
   ```bash
   python simple_api_server.py
   ```
   The API will be available at: http://localhost:8000
   API documentation: http://localhost:8000/docs

2. **Start the frontend development server**
   ```bash
   cd frontend
   npm run dev
   ```
   The dashboard will be available at: http://localhost:5173

#### Option 2: Full API Server (Requires InfluxDB)

1. **Set up InfluxDB** (if using the full version)
   ```bash
   # Install and configure InfluxDB 2.0+
   # Create organization: "datacenter"
   # Create bucket: "cooling_data"
   # Generate authentication token
   ```

2. **Start the full backend server**
   ```bash
   python -m src.api_server
   ```

### Testing

**Run backend tests**
```bash
python -m pytest tests/
```

**Run frontend tests**
```bash
cd frontend
npm test
```

**Build for production**
```bash
cd frontend
npm run build
```

## 📊 Usage

1. **Access the dashboard** at http://localhost:5173
2. **Monitor regions**: View real-time data for all 4 datacenter regions
3. **Submit readings**: Use the form to manually enter sensor data
4. **Request predictions**: Click "Request Prediction" on any region card
5. **Auto-refresh**: Toggle automatic updates every 30 seconds
6. **View alerts**: Monitor temperature and humidity warnings

## 🎯 Demo & Screenshots

### Live Demo
```bash
# Quick Start (2 commands)
python simple_api_server.py &
cd frontend && npm run dev
```
Then visit: http://localhost:5173

### Sample Data Flow
```
1. 📊 Enter Data          2. 🤖 Get Prediction       3. 📈 View Results
   ┌─────────────┐           ┌─────────────┐            ┌─────────────┐
   │ Region: A   │    ➤      │ Analyzing   │     ➤      │ Action:     │
   │ Temp: 28°C  │           │ ML Model    │            │ Increase    │
   │ Humidity:75%│           │ Processing  │            │ Cooling     │
   │ Power: 6kW  │           │ ...         │            │ Conf: 85%   │
   └─────────────┘           └─────────────┘            └─────────────┘
```

### Key Interactions
- 🖱️ **Click** region cards to view detailed information
- 📝 **Fill** the form to submit new sensor readings  
- 🔄 **Toggle** auto-refresh for real-time updates
- 🎯 **Request** ML predictions for cooling optimization
- 📱 **Resize** window to see responsive design in action

## 🔧 Configuration

### Environment Variables

**Backend (.env)**
```env
# Server Configuration
HOST=0.0.0.0
PORT=8000
DEBUG=true

# InfluxDB Configuration (for full API server)
INFLUXDB_URL=http://localhost:8086
INFLUXDB_TOKEN=your-influxdb-token-here
INFLUXDB_ORG=datacenter
INFLUXDB_BUCKET=cooling_data

# ML Model Configuration
ML_MODEL_PATH=models/cooling_predictor.joblib
PREDICTION_CONFIDENCE_THRESHOLD=0.7
```

**Frontend (frontend/.env)**
```env
# API Configuration
VITE_API_BASE_URL=http://localhost:8000

# Development Settings
VITE_AUTO_REFRESH_INTERVAL=30
VITE_ENABLE_DEBUG=true
```

### API Endpoints

- `GET /` - API health check
- `POST /api/sensor-data` - Submit sensor readings
- `POST /api/predict-cooling` - Request cooling predictions
- `GET /docs` - Interactive API documentation

## 🧪 Testing Coverage

The project includes comprehensive testing:
- **137 unit tests** for frontend components, hooks, and services
- **Property-based testing** for data validation
- **Integration tests** for API workflows
- **Error handling tests** for network failures and edge cases

## 🛠️ Development

### Code Quality Tools

- **TypeScript** for type safety
- **ESLint** for code linting
- **Prettier** for code formatting
- **Vitest** for testing
- **Tailwind CSS** for consistent styling

### Key Components

- **RegionCard**: Displays sensor data and alerts for each region
- **SensorInputForm**: Manual data entry with validation
- **APIService**: Handles all backend communication
- **StorageService**: Manages local data persistence
- **Custom Hooks**: Reusable state management logic

## 📈 Performance Features

- **Automatic data pruning**: Limits stored data to 1000 points per region
- **Optimized builds**: Vite bundling with code splitting
- **Responsive design**: Mobile-first approach
- **Error boundaries**: Graceful error handling
- **Loading states**: User feedback during operations

## 🔍 Troubleshooting

### Common Issues

1. **Port conflicts**: Ensure ports 8000 and 5173 are available
2. **API connection**: Check that the backend server is running
3. **Form not working**: Hard refresh the browser (Ctrl+Shift+R)
4. **Build errors**: Run `npm install` to update dependencies

### Debug Mode

The form includes debug information showing current input values. Check the browser console for detailed error messages.

## 📝 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🤝 Contributing

We welcome contributions! Here's how you can help:

```
🐛 Bug Reports     💡 Feature Ideas     🔧 Code Changes     📚 Documentation
┌─────────────┐    ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│ • Issues    │    │ • Proposals │     │ • Pull Reqs │     │ • README    │
│ • Bug Fixes │    │ • Designs   │     │ • Reviews   │     │ • Guides    │
│ • Testing   │    │ • Feedback  │     │ • Refactor  │     │ • Examples  │
└─────────────┘    └─────────────┘     └─────────────┘     └─────────────┘
```

### Development Workflow
1. 🍴 Fork the repository
2. 🌿 Create a feature branch (`git checkout -b feature/amazing-feature`)
3. 💻 Make your changes with tests
4. ✅ Run the test suite (`npm test` & `pytest`)
5. 📝 Commit your changes (`git commit -m 'Add amazing feature'`)
6. 🚀 Push to the branch (`git push origin feature/amazing-feature`)
7. 🔄 Open a Pull Request

## 📞 Support & Community

### Getting Help
- 📖 **Documentation**: Check this README and inline code comments
- 🐛 **Issues**: Report bugs via GitHub Issues
- 💬 **Discussions**: Join GitHub Discussions for questions
- 📧 **Contact**: Reach out for collaboration opportunities

### Project Status
- ✅ **Active Development**: Regular updates and improvements
- 🧪 **Testing**: Comprehensive test suite (137+ tests)
- 📈 **Performance**: Optimized for production use
- 🔒 **Security**: Following best practices

---

<div align="center">

### 🌟 Star this repository if you found it helpful!

**Built with ❤️ for the datacenter community**

[⭐ Star](https://github.com/your-username/datacenter-cooling-dashboard) • [🐛 Report Bug](https://github.com/your-username/datacenter-cooling-dashboard/issues) • [💡 Request Feature](https://github.com/your-username/datacenter-cooling-dashboard/issues)

</div>