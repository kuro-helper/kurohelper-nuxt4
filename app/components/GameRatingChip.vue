<template>
  <v-chip
    v-if="rating != null"
    size="small"
    color="warning"
    variant="tonal"
    prepend-icon="mdi-star"
  >
    {{ rating }} 分
  </v-chip>
</template>

<script setup lang="ts">
defineProps<{ rating: number | null }>();
</script>
