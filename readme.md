A simple calendar plugin for quartz 5.

<img src="images/component.png" width="200" alt="An image of the calendar component"/>

## Installation

To install it, run 

```bash
npx quartz plugin add github:George-Ober/quartz-calendar
```

## Configuration

By default, installing this plugin adds this entry in `quartz.config.yaml`

```yaml
- source: github:George-Ober/quartz-calendar
    enabled: true
    options:
      folder: ""
      dailyNoteFormat: YYYY-MM-DD
      weekStart: monday
      showWeekNumbers: false
      title: Calendar
      prefetch: false
      popovers: false
    order: 50
    layout:
      position: right
      priority: 20
```

