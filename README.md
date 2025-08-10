# KnobRotator

A modern, accessible rotating knobs plugin for web applications, similar to those found in DAW applications, used for things like volume, pan, EQ controls, and more.

## ✨ Features

- **Modern TypeScript Implementation** - Fully typed with comprehensive TypeScript support
- **Universal Compatibility** - Works as standalone library or jQuery plugin
- **Touch & Mouse Support** - Responsive to both touch and mouse interactions
- **Keyboard Navigation** - Full keyboard accessibility with arrow keys, Page Up/Down, Home/End
- **Accessibility First** - Complete ARIA support, screen reader compatibility, high contrast mode
- **Multiple Themes** - 12+ built-in themes from modern to vintage, audio equipment styles
- **Smooth Animations** - Configurable easing functions and animation durations
- **Detent Support** - Snap-to-center functionality with configurable thresholds
- **Discrete Steps** - Support for stepped controls (e.g., 5-position switches)
- **Auto-initialization** - Set up knobs using data attributes
- **Event System** - Comprehensive event system for value changes, drag states, etc.
- **Responsive Design** - Works on desktop, tablet, and mobile devices
- **Tree-shakeable** - ES modules support for optimal bundle sizes

## 🚀 Quick Start

### Installation

```bash
npm install knob-rotator
```

### Basic Usage

```javascript
import KnobRotator from "knob-rotator";
import "knob-rotator/dist/knob-rotator.css";

// Create a simple volume knob
const volumeKnob = KnobRotator.create("#volume-input", {
  minimumValue: 0,
  maximumValue: 100,
  dragVertical: true,
  ariaLabel: "Volume Control",
});

// Listen for changes
volumeKnob.on("change", (event) => {
  console.log("Volume:", event.value);
});
```

### jQuery Plugin

```javascript
// Initialize with jQuery
$("#pan-control").knobRotator({
  minimumValue: -100,
  maximumValue: 100,
  detent: true,
  detentValue: 0,
  dragVertical: false,
});

// Get/set values
const value = $("#pan-control").knobRotator("getValue");
$("#pan-control").knobRotator("setValue", 25, true); // animate to 25
```

### Auto-initialization

```html
<!-- Add to your HTML element -->
<html data-knob-auto-init>
  <!-- Configure knobs with data attributes -->
  <input type="range" data-knob-rotator data-knob-min="0" data-knob-max="100" data-knob-detent="true" data-knob-aria-label="Volume Control" value="75" />
</html>
```

## 📖 Documentation

### Configuration Options

| Option              | Type     | Default          | Description                                        |
| ------------------- | -------- | ---------------- | -------------------------------------------------- |
| `minimumValue`      | number   | -100             | Minimum knob value                                 |
| `maximumValue`      | number   | 100              | Maximum knob value                                 |
| `dragVertical`      | boolean  | true             | Drag vertically (true) or horizontally (false)     |
| `detent`            | boolean  | false            | Enable snap-to-center functionality                |
| `detentValue`       | number   | 0                | Value to snap to when detent is enabled            |
| `detentThreshold`   | number   | 10               | Range around detent value that triggers snapping   |
| `discreteSteps`     | boolean  | false            | Enable discrete steps instead of continuous values |
| `stepCount`         | number   | 2                | Number of discrete steps                           |
| `animationDuration` | number   | 200              | Animation duration in milliseconds                 |
| `animationEasing`   | string   | 'ease-out'       | CSS easing function or custom function             |
| `touchEnabled`      | boolean  | true             | Enable touch/mobile support                        |
| `keyboardEnabled`   | boolean  | true             | Enable keyboard navigation                         |
| `keyboardStep`      | number   | 1                | Step size for keyboard navigation                  |
| `ariaLabel`         | string   | 'Rotary Control' | ARIA label for accessibility                       |
| `classes`           | string[] | ['knob-rotator'] | CSS classes to apply                               |

### Methods

```javascript
// Value management
knob.getValue()                    // Get current value
knob.setValue(value, animate?)     // Set value with optional animation

// State management
knob.enable()                      // Enable the knob
knob.disable()                     // Disable the knob
knob.isEnabled()                   // Check if enabled

// Configuration
knob.getOptions()                  // Get current options
knob.setOptions(options)           // Update options

// Event handling
knob.on(event, handler)            // Add event listener
knob.off(event, handler?)          // Remove event listener

// Lifecycle
knob.refresh()                     // Refresh/redraw the knob
knob.destroy()                     // Destroy and clean up
```

### Events

| Event         | Description            | Data                             |
| ------------- | ---------------------- | -------------------------------- |
| `change`      | Value changed          | `{ value, previousValue, knob }` |
| `dragstart`   | Drag operation started | `{ knob }`                       |
| `drag`        | During drag operation  | `{ value, knob }`                |
| `dragend`     | Drag operation ended   | `{ knob }`                       |
| `enterdetent` | Entered detent range   | `{ knob }`                       |
| `leavedetent` | Left detent range      | `{ knob }`                       |
| `minvalue`    | Reached minimum value  | `{ knob }`                       |
| `maxvalue`    | Reached maximum value  | `{ knob }`                       |

### Factory Functions

```javascript
// Create single knob
KnobRotator.create(element, options);

// Create multiple knobs
KnobRotator.createMultiple(selector, options);

// Get existing knob
KnobRotator.get(element);

// Auto-initialize all knobs
KnobRotator.autoInit();

// Create with preset
KnobRotator.createWithPreset(element, "volume", customOptions);
```

### Presets

```javascript
// Available presets
"volume"; // 0-100, vertical drag
"pan"; // -100 to 100, horizontal drag, center detent
"eq"; // -12 to 12 dB, center detent
"filter"; // 20-20000 Hz, logarithmic
"tempo"; // 60-200 BPM, discrete steps
```

## 🎨 Themes

KnobRotator comes with 12+ built-in themes:

```css
/* Apply themes with CSS classes */
.knob-rotator--theme-modern     /* Modern flat design */
/* Modern flat design */
.knob-rotator--theme-vintage    /* Vintage analog style */
.knob-rotator--theme-neon       /* Cyberpunk neon */
.knob-rotator--theme-glass      /* Glass morphism */
.knob-rotator--theme-minimal    /* Clean minimal */
.knob-rotator--theme-neumorphism /* Soft neumorphism */
.knob-rotator--theme-retro      /* 80s retro */
.knob-rotator--theme-material   /* Material Design */
.knob-rotator--theme-ios        /* iOS style */
.knob-rotator--theme-android    /* Android Material */
.knob-rotator--theme-audio      /* Audio equipment */
.knob-rotator--theme-studio; /* Professional studio */
```

### Custom Themes

Create custom themes using CSS custom properties:

```css
.my-custom-knob {
  --knob-rotator-primary-color: #ff6b6b;
  --knob-rotator-secondary-color: #4ecdc4;
  --knob-rotator-border-radius: 10px;
}
```

## ♿ Accessibility

KnobRotator is built with accessibility in mind:

- **ARIA Support** - Full ARIA slider implementation
- **Keyboard Navigation** - Arrow keys, Page Up/Down, Home/End
- **Screen Reader** - Announces value changes and instructions
- **High Contrast** - Adapts to high contrast mode preferences
- **Reduced Motion** - Respects prefers-reduced-motion settings
- **Focus Management** - Proper focus indicators and management

### Keyboard Controls

| Key       | Action                 |
| --------- | ---------------------- |
| ↑/→       | Increase value by step |
| ↓/←       | Decrease value by step |
| Page Up   | Increase by large step |
| Page Down | Decrease by large step |
| Home      | Set to minimum value   |
| End       | Set to maximum value   |

## 🔧 Advanced Usage

### Grouping Knobs

```javascript
// Create linked knobs that share values
const group = KnobRotator.createGroup([knob1, knob2, knob3], {
  linkValues: true,
});

// Operations on the group
group.setValue(50);
group.setOptions({ animationDuration: 300 });
group.enable();
```

### Custom Animations

```javascript
const knob = KnobRotator.create("#my-knob", {
  animationDuration: 500,
  animationEasing: "cubic-bezier(0.4, 0.0, 0.2, 1)",
});

// Or use a custom easing function
const knob2 = KnobRotator.create("#my-knob2", {
  animationEasing: (t) => t * t * (3 - 2 * t), // smoothstep
});
```

### Event-Driven Updates

```javascript
knob.on("change", (event) => {
  // Update other UI elements
  document.getElementById("display").textContent = event.value;

  // Trigger other actions
  if (event.value > 80) {
    showWarning("High volume!");
  }
});

knob.on("enterdetent", () => {
  // Visual feedback for detent
  knob.getContainer().classList.add("in-detent");
});
```

## 🏗️ Building from Source

```bash
# Install dependencies
npm install

# Build for production
npm run build

# Run development server
npm run dev

# Run tests
npm test

# Lint code
npm run lint
```

## 📱 Browser Support

- **Modern Browsers** - Chrome 60+, Firefox 60+, Safari 12+, Edge 79+
- **Mobile** - iOS Safari 12+, Android Chrome 60+
- **Optional** - jQuery 3.0+ (for plugin functionality)

## 🆙 Migration from knobRot 0.2.3

The new KnobRotator is largely compatible with the old knobRot plugin:

```javascript
// Old knobRot
$("#myKnob").knobRot({
  minimumValue: 0,
  maximumValue: 100,
  frameCount: 64,
});

// New KnobRotator
$("#myKnob").knobRotator({
  minimumValue: 0,
  maximumValue: 100,
  frameCount: 64, // Still supported for sprite-based knobs
});
```

### Breaking Changes

- Method names use camelCase (e.g., `getValue` instead of `get`)
- Some options renamed for clarity
- Enhanced TypeScript support
- Modern browser requirements

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines and submit pull requests to our repository.

## 📄 License

MIT License - see LICENSE file for details.

## 🔗 Links

- [Demo Page](https://your-demo-url.com)
- [API Documentation](https://your-docs-url.com)
- [GitHub Repository](https://github.com/username/knob-rotator)
- [npm Package](https://npmjs.com/package/knob-rotator)

---

**KnobRotator** - Making web audio interfaces more intuitive and accessible.
