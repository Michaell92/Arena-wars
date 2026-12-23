<template>
  <header>
    <router-link to="/">
      <img :src="assets.logo" alt="" width="32" height="32" />
      ArenaWars
    </router-link>
    <a
      href="https://github.com/michaell92/Arena-wars"
      target="_blank"
      rel="noopener"
      >GitHub</a
    >
  </header>
</template>

<script setup>
import { assets } from "../../config/index.js";
</script>
