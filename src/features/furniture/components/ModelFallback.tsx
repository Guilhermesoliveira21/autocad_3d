import { Component, type ReactNode } from "react";

// Suspense handles loading, not rejected GLTF requests. Keep the editable model visible.
export class ModelFallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
