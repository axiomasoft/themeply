<script setup lang="ts">
const theme = useTheme()
</script>

<template>
  <div class="page-shell">
    <header class="site-header">
      <a href="/">Themeply</a>
      <nav class="site-nav" aria-label="Primary">
        <a href="#foundation">Foundation</a>
        <a href="#components">Components</a>
      </nav>
      <button class="btn nav-burger" popovertarget="nav-menu" aria-label="Open navigation menu">
        Menu
      </button>
      <div id="nav-menu" class="nav-menu site-nav" popover>
        <a href="#foundation">Foundation</a>
        <a href="#components">Components</a>
      </div>
    </header>
    <main>
      <section class="hero">
        <h1>Themeply playground</h1>
        <p>Typed tokens → CSS variables → adapters, in one package.</p>
      </section>
      <section id="foundation" class="section stack">
        <h2>Foundation</h2>
        <p>CSS layers and semantic custom properties generated from typed tokens.</p>
      </section>
      <section id="components" class="section stack">
        <p>CSS foundation pushed by <code>@themeply/nuxt</code> (tokens + layers).</p>
        <div class="cluster">
          <button class="btn">Primary</button>
          <button class="btn btn--outline">Outline</button>
          <span class="badge">Badge</span>
          <button class="btn" @click="theme.toggle()">
            Theme: {{ theme.theme.value }} ({{ theme.isDark.value ? 'dark' : 'light' }})
          </button>
          <div class="cluster" role="group" aria-label="Theme preference">
            <button
              v-for="p in ['light', 'dark', 'system']"
              :key="p"
              class="btn"
              :class="{ 'btn--outline': theme.preference.value !== p }"
              :aria-pressed="theme.preference.value === p"
              @click="theme.set(p)"
            >
              {{ p }}
            </button>
          </div>
        </div>
      </section>
    </main>
    <footer class="site-footer">
      <p>Themeply playground</p>
    </footer>
  </div>
</template>
