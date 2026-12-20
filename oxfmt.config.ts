import sharedConfig from '@vsokolov/oxc-config/oxfmt'

export default {
    ...sharedConfig,
    // Remove once the shared preset with `semi: true` is published.
    semi: true
}
