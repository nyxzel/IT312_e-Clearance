<script setup>
import {
  TooltipContent,
  TooltipPortal,
  TooltipProvider,
  TooltipRoot,
  TooltipTrigger,
} from 'reka-ui'

defineProps({
  text: { type: String, required: true },
})
</script>

<template>
  <TooltipProvider :delay-duration="150">
    <TooltipRoot>
      <TooltipTrigger as-child>
        <slot />
      </TooltipTrigger>
      <TooltipPortal>
        <TooltipContent :side-offset="6" class="ui-tooltip">
          {{ text }}
        </TooltipContent>
      </TooltipPortal>
    </TooltipRoot>
  </TooltipProvider>
</template>

<style scoped>
.ui-tooltip {
  z-index: 70;
  padding: 5px 9px;
  border-radius: 6px;
  background: var(--landing-ink);
  color: #fff;
  font-family: var(--landing-font);
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  box-shadow: 0 6px 16px -4px rgba(0, 0, 0, 0.24);
  animation: tooltip-in 0.14s var(--ease-emerge) both;
}

@keyframes tooltip-in {
  from {
    opacity: 0;
    transform: translateY(3px) scale(0.97);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}
</style>
