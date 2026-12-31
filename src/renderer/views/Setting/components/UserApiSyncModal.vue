<template>
  <material-modal :show="show" teleport="#view" @close="handleClose" @after-enter="$refs.input && $refs.input.focus()">
    <main :class="$style.main">
      <h2>{{ $t('user_api_sync__title') }}</h2>
      <base-input
        ref="input"
        v-model="url"
        :class="$style.input"
        type="url"
        :placeholder="$t('user_api_sync__input_tip')"
        @submit="handleSubmit"
      />
      <p :class="$style.meta">{{ $t('user_api_sync__last_time', { time: formattedTime }) }}</p>
      <p :class="$style.meta">{{ $t('user_api_sync__format_tip') }}</p>
      <div :class="$style.checks">
        <base-checkbox id="user_api_sync_remove_missing" v-model="removeMissing" :label="$t('user_api_sync__remove_missing')" />
        <base-checkbox id="user_api_sync_auto_sync" v-model="autoSync" :label="$t('user_api_sync__auto_sync')" />
      </div>
      <div :class="$style.footer">
        <base-btn :class="$style.btn" @click="handleClose">{{ $t('btn_close') }}</base-btn>
        <base-btn :class="$style.btn" :disabled="disabled" @click="handleSubmit">{{ btnText }}</base-btn>
      </div>
    </main>
  </material-modal>
</template>

<script>
import { dialog } from '@renderer/plugins/Dialog'
import { getUserApiSyncConfig, saveUserApiSyncConfig, syncUserApisFromUrl } from '@renderer/core/userApiSync'

const formatTime = (ts) => {
  if (!ts) return '-'
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

export default {
  props: {
    show: {
      type: Boolean,
      default: false,
    },
  },
  emits: ['update:show'],
  data() {
    return {
      url: '',
      removeMissing: true,
      autoSync: false,
      lastSyncTime: 0,
      disabled: false,
      btnText: '',
    }
  },
  computed: {
    formattedTime() {
      return formatTime(this.lastSyncTime)
    },
  },
  watch: {
    show(n) {
      if (n) {
        const cfg = getUserApiSyncConfig()
        this.url = cfg.url
        this.removeMissing = cfg.removeMissing
        this.autoSync = cfg.autoSync
        this.lastSyncTime = cfg.lastSyncTime
        this.disabled = false
        this.btnText = this.$t('user_api_sync__btn_confirm')
      }
    },
  },
  methods: {
    persistOnly() {
      const cfg = getUserApiSyncConfig()
      saveUserApiSyncConfig({
        ...cfg,
        url: this.url.trim(),
        removeMissing: this.removeMissing,
        autoSync: this.autoSync,
      })
    },
    handleClose() {
      if (!this.disabled) this.persistOnly()
      this.$emit('update:show', false)
    },
    async handleSubmit() {
      const cleanUrl = this.url.trim()
      if (!/^https?:\/\//i.test(cleanUrl)) {
        void dialog(this.$t('user_api_sync__invalid_url'))
        return
      }
      this.disabled = true
      this.btnText = this.$t('user_api_sync__loading')
      try {
        const res = await syncUserApisFromUrl(cleanUrl, {
          removeMissing: this.removeMissing,
          autoSync: this.autoSync,
        })
        this.lastSyncTime = getUserApiSyncConfig().lastSyncTime
        const summary = this.$t('user_api_sync__result', res)
        this.$emit('update:show', false)
        void dialog(res.errors.length ? `${summary}\n\n${res.errors.join('\n')}` : summary)
      } catch (err) {
        void dialog(this.$t('user_api_sync__failed', { message: err?.message ?? String(err) }))
      } finally {
        this.disabled = false
        this.btnText = this.$t('user_api_sync__btn_confirm')
      }
    },
  },
}
</script>

<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.main {
  padding: 0 15px;
  width: 470px;
  min-width: 280px;
  display: flex;
  flex-flow: column nowrap;
  min-height: 0;
  h2 {
    font-size: 14px;
    color: var(--color-font);
    line-height: 1.3;
    padding: 15px 0 8px;
  }
}
.input {
  padding: 8px 8px;
}
.meta {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.4;
  color: var(--color-font-label);
}
.checks {
  margin-top: 10px;
  display: flex;
  flex-flow: column nowrap;
  gap: 6px;
  font-size: 13px;
}
.footer {
  margin: 18px 0 15px auto;
}
.btn {
  min-width: 78px;
  +.btn {
    margin-left: 10px;
  }
}
</style>
