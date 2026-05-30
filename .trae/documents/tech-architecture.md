## 1. 架构设计

```mermaid
graph TB
    subgraph "数据采集层"
        GW["模拟网关：每5秒生成温度+GPS数据"]
    end

    subgraph "后端服务层 (Express)"
        API["REST API：/api/sensor-data 接收数据"]
        SSE["SSE 端点：/api/stream 实时推送"]
        BUF["时序缓冲区：内存存储最近10分钟数据"]
        SW["滑动窗口分析引擎"]
        ALERT["预警判定服务"]
    end

    subgraph "前端展示层 (React + ECharts)"
        DASH["监控大屏"]
        CHART["动态折线图"]
        HEAT["区域热力图"]
        LIST["预警列表"]
        DETAIL["车辆详情页"]
    end

    GW -->|"POST /api/sensor-data"| API
    API --> BUF
    BUF --> SW
    SW --> ALERT
    ALERT -->|"预警事件"| SSE
    BUF -->|"原始数据"| SSE
    SSE -->|"EventSource"| DASH
    DASH --> CHART
    DASH --> HEAT
    DASH --> LIST
    DASH --> DETAIL
```

## 2. 技术选型

- **前端**：React@18 + TypeScript + TailwindCSS@3 + Vite
- **图表库**：ECharts@5（echarts-for-react 封装）
- **状态管理**：Zustand
- **路由**：React Router DOM@6
- **后端**：Express@4 + TypeScript（ESM）
- **实时通信**：SSE（Server-Sent Events）
- **数据库**：内存存储（时序缓冲区），无需外部数据库
- **初始化工具**：vite-init（react-express-ts 模板）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 监控大屏页，实时展示温度折线图、热力图、预警列表 |
| `/vehicle/:id` | 车辆详情页，单车温度历史、GPS 轨迹、断链事件时间线 |

## 4. API 定义

### 4.1 数据模型

```typescript
interface SensorData {
  vehicleId: string;
  timestamp: number;
  temperature: number;
  latitude: number;
  longitude: number;
}

interface AlertEvent {
  id: string;
  vehicleId: string;
  timestamp: number;
  temperature: number;
  trendSlope: number;
  riskLevel: "normal" | "warning" | "critical";
  message: string;
}

interface VehicleStatus {
  vehicleId: string;
  currentTemp: number;
  trendSlope: number;
  riskLevel: "normal" | "warning" | "critical";
  lastUpdate: number;
  online: boolean;
}

interface HeatmapPoint {
  latitude: number;
  longitude: number;
  alertCount: number;
}
```

### 4.2 REST API

| 方法 | 路径 | 描述 | 请求体 | 响应 |
|------|------|------|--------|------|
| POST | `/api/sensor-data` | 接收传感器数据 | `SensorData` | `{ success: boolean }` |
| GET | `/api/stream` | SSE 实时数据推送 | - | `EventSource: SensorData \| AlertEvent` |
| GET | `/api/vehicles` | 获取所有车辆状态 | - | `VehicleStatus[]` |
| GET | `/api/vehicles/:id/history` | 获取单车历史数据 | Query: `?from=&to=` | `SensorData[]` |
| GET | `/api/vehicles/:id/alerts` | 获取单车预警记录 | - | `AlertEvent[]` |
| GET | `/api/heatmap` | 获取热力图数据 | - | `HeatmapPoint[]` |

### 4.3 SSE 事件格式

```
event: sensor-data
data: { "vehicleId": "VH-001", "timestamp": 1780134000000, "temperature": -18.5, "latitude": 31.23, "longitude": 121.47 }

event: alert
data: { "id": "alert-001", "vehicleId": "VH-001", "timestamp": 1780134000000, "temperature": -12.3, "trendSlope": 0.8, "riskLevel": "warning", "message": "温度持续上升，疑似制冷机故障" }
```

## 5. 服务端架构图

```mermaid
graph LR
    subgraph "Express Server"
        CTRL["Controller 层：路由处理"]
        SVC["Service 层：业务逻辑"]
        GATEWAY["模拟网关服务：定时生成数据"]
    end

    CTRL --> SVC
    SVC --> BUF["时序缓冲区"]
    GATEWAY -->|"内部调用"| CTRL
```

## 6. 滑动窗口算法设计

### 6.1 算法核心逻辑

1. 每辆车维护一个长度为 120 条记录的环形缓冲区（10 分钟 × 12 次/分钟）
2. 每次新数据到达时，计算窗口内温度的线性回归斜率
3. 斜率判定规则：
   - 斜率 < 0.3°C/min → 正常（`normal`）
   - 0.3 ≤ 斜率 < 0.6°C/min → 注意（`warning`）
   - 斜率 ≥ 0.6°C/min → 严重（`critical`）

### 6.2 线性回归斜率计算

```
slope = (N * Σ(xi*yi) - Σxi * Σyi) / (N * Σ(xi²) - (Σxi)²)
```

其中 xi 为时间序号，yi 为温度值，N 为窗口内数据点数量。

## 7. 模拟网关设计

### 7.1 车辆模拟参数

| 车辆ID | 正常温度范围 | 故障概率 | 路线区域 |
|--------|-------------|----------|----------|
| VH-001 | -18°C ~ -20°C | 15% | 上海市区 |
| VH-002 | -18°C ~ -20°C | 10% | 上海浦东 |
| VH-003 | 2°C ~ 4°C | 20% | 上海嘉定 |
| VH-004 | 2°C ~ 4°C | 12% | 上海松江 |
| VH-005 | -25°C ~ -22°C | 18% | 上海闵行 |
| VH-006 | -18°C ~ -20°C | 8% | 上海宝山 |

### 7.2 故障模拟

- 每辆车有独立的故障概率，故障发生时温度以 0.5~1.5°C/min 的速率上升
- 故障持续 3~8 分钟后自动恢复
- 故障期间 GPS 坐标沿预设路线继续移动
