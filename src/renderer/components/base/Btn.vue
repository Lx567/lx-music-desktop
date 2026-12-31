<template>
  <button
    :class="[$style.btn, {[$style.min]: min}, {[$style.outline]: outline}]"
    tabindex="0"
    :disabled="disabled"
  >
    <slot />
  </button>
</template>

<script>
export default {
  props: {
    min: {
      type: Boolean,
    },
    outline: {
      type: Boolean,
      default: false,
    },
    disabled: {
      type: Boolean,
      default: false,
    },
  },
}
</script>


<style lang="less" module>
@import '@renderer/assets/styles/layout.less';

.btn {
  display: inline-block;
  border: none;
  border-radius: @form-radius;
  cursor: pointer;
  padding: 8px 16px;
  color: var(--color-button-font);
  outline: none;
  transition: background-color 0.2s ease, transform 0.16s cubic-bezier(0.22, 1, 0.36, 1);
  background-color: var(--color-button-background);
  font-size: 13.5px;
  font-weight: 500;
  &[disabled] {
    opacity: .4;
    cursor: default;
  }

  &.outline {
    background-color: transparent;
  }

  &:hover:not([disabled]) {
    background-color: var(--color-button-background-hover);
  }
  &:active:not([disabled]) {
    background-color: var(--color-button-background-active);
    transform: scale(0.97);
  }
}

.min {
  padding: 4px 10px;
  font-size: 12px;
  border-radius: 6px;
}

</style>
