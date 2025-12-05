class WebSocketService {
  constructor() {
    this.ws = null;
    this.isConnected = false;
    this.reconnectInterval = 5000;
    this.listeners = new Map();
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 10;
    this.shouldReconnect = true;
  }

  connect(url = "ws://localhost:5172/ws") {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      console.log("[WS] Already connected");
      return;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    console.log(`[WS] Connecting to ${url}`);
    this.ws = new WebSocket(url);

    this.ws.onopen = () => {
      console.log("[WS] Connected to IMS");
      this.isConnected = true;
      this.reconnectAttempts = 0;
      this.emit("connected");
    };

    this.ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        console.log("[WS] Received:", message);
        this.handleMessage(message);
      } catch (error) {
        console.error("[WS] Error parsing message:", error);
      }
    };

    this.ws.onclose = () => {
      console.log("[WS] Connection closed");
      this.isConnected = false;
      this.emit("disconnected");
      if (this.shouldReconnect) {
        this.attemptReconnect();
      }
    };

    this.ws.onerror = (error) => {
      console.error("[WS] Error:", error);
      this.emit("error", error);
    };
  }

  attemptReconnect() {
    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      console.error("[WS] Max reconnection attempts reached");
      return;
    }

    this.reconnectAttempts++;
    console.log(
      `[WS] Reconnecting in ${this.reconnectInterval / 1000}s (attempt ${this.reconnectAttempts})`
    );

    setTimeout(() => {
      this.connect();
    }, this.reconnectInterval);
  }

  handleMessage(message) {
    switch (message.type) {
      case "stock_changed":
        this.emit("stock_changed", message);
        break;
      case "stock_updated":
        this.emit("stock_updated", message);
        break;
      case "stock_info":
        this.emit("stock_info", message);
        break;
      case "error":
        this.emit("error", message);
        break;
      default:
        console.log("[WS] Unknown message type:", message.type);
    }
  }

  on(event, callback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, []);
    }
    this.listeners.get(event).push(callback);
  }

  off(event, callback) {
    if (!this.listeners.has(event)) return;
    const callbacks = this.listeners.get(event);
    const index = callbacks.indexOf(callback);
    if (index > -1) {
      callbacks.splice(index, 1);
    }
  }

  emit(event, data) {
    if (!this.listeners.has(event)) return;
    this.listeners.get(event).forEach((callback) => callback(data));
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export default new WebSocketService();
