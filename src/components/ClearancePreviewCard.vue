<script setup>
import { Check } from 'lucide-vue-next'

defineProps({
  footnote: {
    type: String,
    default: 'Example view · Student details are sample data',
  },
})

const officeStatuses = [
  { office: 'Registrar', detail: 'Enrollment verified', pill: 'Cleared', cleared: true },
  { office: 'Library', detail: 'One item needs attention', pill: 'On hold', cleared: false },
  { office: 'Accounting', detail: 'Awaiting office update', pill: 'Pending', cleared: false },
  { office: 'Student Affairs', detail: 'No active holds', pill: 'Cleared', cleared: true },
]
</script>

<template>
  <div class="status-card">
    <div class="card-heading">
      <div>
        <p class="card-kicker">YOUR CLEARANCE</p>
        <h2>Office status</h2>
      </div>
      <span class="card-avatar">JD</span>
    </div>

    <div class="card-student">
      <span>Jordan Dela Cruz</span>
      <span>2023-•••28</span>
    </div>

    <div class="progress-label">
      <span>Clearance progress</span>
      <strong>2 of 4</strong>
    </div>
    <div class="progress-track"><span></span></div>

    <ul class="office-status">
      <li v-for="item in officeStatuses" :key="item.office">
        <span class="office-icon" :class="item.cleared ? 'cleared' : 'pending'">
          <Check v-if="item.cleared" :size="15" />
          <span v-else></span>
        </span>
        <span class="office-name">
          {{ item.office }}
          <small>{{ item.detail }}</small>
        </span>
        <span class="status-pill" :class="{ 'status-pending': !item.cleared }">
          {{ item.pill }}
        </span>
      </li>
    </ul>

    <div class="card-footnote">
      <span></span>
      {{ footnote }}
    </div>
  </div>
</template>

<style scoped>
.status-card {
  width: 100%;
  max-width: 460px;
  padding: 25px 26px 19px;
  border: 1px solid #ebebeb;
  border-radius: 11px;
  background: var(--landing-surface);
  box-shadow: 0 25px 70px -50px #0000003d;
}

.card-heading,
.card-student,
.progress-label,
.office-status li {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-kicker {
  margin: 0 0 6px;
  color: var(--landing-muted);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.11em;
}

.card-heading h2 {
  margin: 0;
  color: var(--landing-ink);
  font-size: 18px;
  font-weight: 650;
  letter-spacing: -0.04em;
}

.card-avatar {
  display: grid;
  width: 35px;
  height: 35px;
  place-items: center;
  border-radius: 50%;
  color: #565656;
  background: #f1f1f1;
  font-size: 10px;
  font-weight: 700;
}

.card-student {
  margin-top: 20px;
  padding-bottom: 17px;
  border-bottom: 1px solid #eee;
  color: #666;
  font-size: 10px;
}

.card-student span:first-child {
  color: #333;
  font-weight: 700;
}

.progress-label {
  margin-top: 18px;
  color: #777;
  font-size: 10px;
}

.progress-label strong {
  color: #444;
  font-weight: 700;
}

.progress-track {
  height: 4px;
  margin-top: 9px;
  overflow: hidden;
  border-radius: 4px;
  background: #ededed;
}

.progress-track span {
  display: block;
  width: 50%;
  height: 100%;
  border-radius: inherit;
  background: var(--landing-green);
}

.office-status {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
}

.office-status li {
  justify-content: flex-start;
  gap: 11px;
  min-height: 59px;
  border-bottom: 1px solid #f0f0f0;
}

.office-icon {
  display: grid;
  flex: 0 0 25px;
  width: 25px;
  height: 25px;
  place-items: center;
  border-radius: 50%;
}

.office-icon.cleared {
  color: #59715e;
  background: var(--landing-green-tint);
}

.office-icon.pending {
  border: 1px solid #dedede;
}

.office-icon.pending span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: #a4a4a4;
}

.office-name {
  flex: 1;
  color: #303030;
  font-size: 11px;
  font-weight: 700;
}

.office-name small {
  display: block;
  margin-top: 3px;
  color: #969696;
  font-size: 9px;
  font-weight: 500;
}

.status-pill {
  padding: 5px 8px;
  border-radius: 4px;
  color: var(--landing-green-ink);
  background: var(--landing-green-tint);
  font-size: 8px;
  font-weight: 700;
}

.status-pending {
  color: #777;
  background: #f2f2f2;
}

.card-footnote {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-top: 15px;
  color: #9a9a9a;
  font-size: 8px;
}

.card-footnote span {
  width: 5px;
  height: 5px;
  border-radius: 50%;
  background: var(--landing-green);
}

@media (max-width: 680px) {
  .status-card {
    max-width: none;
    padding-inline: 20px;
  }
}
</style>
