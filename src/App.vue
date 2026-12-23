<template>
  <TheHeader />
  <router-view />
</template>

<script setup>
import TheHeader from "./components/layout/TheHeader.vue";
</script>

<style lang="scss">
@import "./scss/style.scss";
</style>
