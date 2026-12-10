<script setup>
import { ref, reactive, computed, onUnmounted } from 'vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()

const email = 'andres.sistemas98@gmail.com'
const linkedin = 'https://linkedin.com/in/andrés-godoy-b374a637a'
const github = 'https://github.com/Vinssmoke7'
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${email}`

const cards = [
  { key: 'email', icon: 'pi-envelope', value: email, href: `mailto:${email}` },
  { key: 'linkedin', icon: 'pi-linkedin', value: 'andr\u00e9s-godoy', href: linkedin, external: true },
  { key: 'github', icon: 'pi-github', value: 'github.com/Vinssmoke7', href: github, external: true },
  { key: 'location', icon: 'pi-map-marker', value: null, href: null },
]

const copied = ref(false)
let copyTimer = null

const copyEmail = async () => {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(email)
    } else {
      const textarea = document.createElement('textarea')
      textarea.value = email
      textarea.setAttribute('readonly', '')
      textarea.style.position = 'fixed'
      textarea.style.opacity = '0'
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      document.body.removeChild(textarea)
    }
    copied.value = true
    if (copyTimer) clearTimeout(copyTimer)
    copyTimer = setTimeout(() => {
      copied.value = false
    }, 2200)
  } catch {
    copied.value = false
  }
}

onUnmounted(() => {
  if (copyTimer) clearTimeout(copyTimer)
})

const selectedTopic = ref('job')
const status = ref('idle') // 'idle' | 'submitting' | 'success' | 'error'

const form = reactive({
  name: '',
  email: '',
  subject: '',
  message: '',
  honey: '',
})

const errors = reactive({
  name: '',
  email: '',
  subject: '',
  message: '',
})

const topics = computed(() => t('contact.form.topics'))
const activeTopicLabel = computed(
  () => topics.value.find((item) => item.id === selectedTopic.value)?.label || ''
)

const selectTopic = (topic) => {
  const defaultSubjects = topics.value.map((item) => item.defaultSubject).filter(Boolean)
  const currentSubject = form.subject.trim()

  selectedTopic.value = topic.id
  if (!currentSubject || defaultSubjects.includes(currentSubject)) {
    form.subject = topic.defaultSubject
    errors.subject = ''
  }
}

const clearError = (field) => {
  if (errors[field]) errors[field] = ''
  if (status.value === 'error') status.value = 'idle'
}

const validate = () => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  errors.name = form.name.trim() ? '' : t('contact.form.errors.nameRequired')

  if (!form.email.trim()) {
    errors.email = t('contact.form.errors.emailRequired')
  } else if (!emailRegex.test(form.email.trim())) {
    errors.email = t('contact.form.errors.emailInvalid')
  } else {
    errors.email = ''
  }

  errors.subject = form.subject.trim() ? '' : t('contact.form.errors.subjectRequired')
  errors.message =
    form.message.trim().length >= 10 ? '' : t('contact.form.errors.messageRequired')

  return !errors.name && !errors.email && !errors.subject && !errors.message
}

const mailtoFallbackHref = computed(() => {
  const subject = form.subject.trim() || activeTopicLabel.value || 'Contacto desde Portafolio'
  const bodyLines = [
    form.message.trim(),
    '',
    '---',
    form.name.trim() ? `Nombre: ${form.name.trim()}` : '',
    form.email.trim() ? `Correo: ${form.email.trim()}` : '',
    activeTopicLabel.value ? `Motivo: ${activeTopicLabel.value}` : '',
  ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))

  const params = new URLSearchParams({
    subject,
    body: bodyLines.join('\n'),
  })
  return `mailto:${email}?${params.toString()}`
})

const handleSubmit = async () => {
  if (status.value === 'submitting') return
  if (!validate()) return

  // Honeypot anti-spam silencioso
  if (form.honey) {
    status.value = 'success'
    return
  }

  status.value = 'submitting'

  try {
    const response = await fetch(FORMSUBMIT_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        name: form.name.trim(),
        email: form.email.trim(),
        topic: activeTopicLabel.value,
        _subject: `[Portafolio] ${form.subject.trim()}`,
        message: form.message.trim(),
        _template: 'table',
        _captcha: 'false',
        _honey: '',
      }),
    })

    const data = await response.json().catch(() => ({}))
    if (!response.ok || data.success === false || data.success === 'false') {
      throw new Error('Form submission failed')
    }

    status.value = 'success'
  } catch {
    status.value = 'error'
  }
}

const resetForm = () => {
  form.name = ''
  form.email = ''
  form.subject = ''
  form.message = ''
  form.honey = ''
  errors.name = ''
  errors.email = ''
  errors.subject = ''
  errors.message = ''
  status.value = 'idle'
}
</script>

<template>
  <section id="contacto" class="section">
    <div class="container">
      <header class="section__head section__head--center">
        <span class="section__tag">{{ t('contact.tag') }}</span>
        <h2 class="section__title">{{ t('contact.title') }}</h2>
        <p class="section__subtitle">{{ t('contact.subtitle') }}</p>
      </header>

      <div class="row g-4 align-items-stretch">
        <!-- Columna izquierda: Disponibilidad y canales -->
        <div class="col-lg-5">
          <div class="info-panel">
            <div class="availability">
              <span class="availability__dot" aria-hidden="true"></span>
              <div class="availability__body">
                <strong class="availability__title">{{ t('contact.availability') }}</strong>
                <span class="availability__meta">{{ t('contact.responseTime') }}</span>
              </div>
            </div>

            <div class="channels">
              <template v-for="card in cards" :key="card.key">
                <div v-if="card.key === 'email'" class="contact contact--email">
                  <a class="contact__main" :href="card.href">
                    <span class="contact__icon"><i :class="`pi ${card.icon}`"></i></span>
                    <div class="contact__body">
                      <span class="contact__label">{{ t(`contact.labels.${card.key}`) }}</span>
                      <span class="contact__value">{{ card.value }}</span>
                    </div>
                  </a>
                  <button
                    type="button"
                    class="contact__copy"
                    :class="{ 'is-copied': copied }"
                    :aria-label="t('contact.copyEmail')"
                    :title="copied ? t('contact.copied') : t('contact.copyEmail')"
                    @click="copyEmail"
                  >
                    <i :class="copied ? 'pi pi-check' : 'pi pi-copy'"></i>
                    <span>{{ copied ? t('contact.copied') : t('contact.copyEmail') }}</span>
                  </button>
                </div>

                <component
                  v-else
                  :is="card.href ? 'a' : 'div'"
                  class="contact"
                  :href="card.href || undefined"
                  :target="card.external ? '_blank' : undefined"
                  :rel="card.external ? 'noopener' : undefined"
                >
                  <span class="contact__icon"><i :class="`pi ${card.icon}`"></i></span>
                  <div class="contact__body">
                    <span class="contact__label">{{ t(`contact.labels.${card.key}`) }}</span>
                    <span class="contact__value">
                      {{ card.value ?? t('contact.locationValue') }}
                    </span>
                  </div>
                  <i v-if="card.href" class="pi pi-arrow-up-right contact__arrow"></i>
                </component>
              </template>
            </div>
          </div>
        </div>

        <!-- Columna derecha: Compositor de mensaje -->
        <div class="col-lg-7">
          <div class="composer">
            <div class="composer__bar">
              <span class="dot dot--red"></span>
              <span class="dot dot--yellow"></span>
              <span class="dot dot--green"></span>
              <span class="composer__file">{{ t('contact.form.file') }}</span>
              <span class="composer__status">{{ t('contact.form.statusReady') }}</span>
            </div>

            <div class="composer__body">
              <div v-if="status === 'success'" class="composer__success" role="status" aria-live="polite">
                <span class="success__icon">
                  <i class="pi pi-check"></i>
                </span>
                <h3 class="success__title">{{ t('contact.form.successTitle') }}</h3>
                <p class="success__text">{{ t('contact.form.successText') }}</p>
                <button type="button" class="btn-secondary" @click="resetForm">
                  <i class="pi pi-refresh"></i>
                  {{ t('contact.form.sendAnother') }}
                </button>
              </div>

              <form v-else class="form" novalidate @submit.prevent="handleSubmit">
                <!-- Honeypot anti-spam -->
                <input
                  v-model="form.honey"
                  type="text"
                  name="_honey"
                  class="form__honey"
                  tabindex="-1"
                  autocomplete="off"
                  aria-hidden="true"
                />

                <div class="topics">
                  <span class="field__label">{{ t('contact.form.topicLabel') }}</span>
                  <div class="topics__list" role="group" :aria-label="t('contact.form.topicLabel')">
                    <button
                      v-for="topic in topics"
                      :key="topic.id"
                      type="button"
                      class="topic-chip"
                      :class="{ 'is-active': selectedTopic === topic.id }"
                      @click="selectTopic(topic)"
                    >
                      {{ topic.label }}
                    </button>
                  </div>
                </div>

                <div class="row g-3">
                  <div class="col-sm-6">
                    <div class="field">
                      <label class="field__label" for="contact-name">
                        {{ t('contact.form.nameLabel') }}
                      </label>
                      <input
                        id="contact-name"
                        v-model="form.name"
                        type="text"
                        class="field__control"
                        :class="{ 'is-invalid': errors.name }"
                        :placeholder="t('contact.form.namePlaceholder')"
                        :aria-invalid="Boolean(errors.name)"
                        :aria-describedby="errors.name ? 'error-name' : undefined"
                        autocomplete="name"
                        @input="clearError('name')"
                      />
                      <span v-if="errors.name" id="error-name" class="field__error">
                        {{ errors.name }}
                      </span>
                    </div>
                  </div>

                  <div class="col-sm-6">
                    <div class="field">
                      <label class="field__label" for="contact-email">
                        {{ t('contact.form.emailLabel') }}
                      </label>
                      <input
                        id="contact-email"
                        v-model="form.email"
                        type="email"
                        class="field__control"
                        :class="{ 'is-invalid': errors.email }"
                        :placeholder="t('contact.form.emailPlaceholder')"
                        :aria-invalid="Boolean(errors.email)"
                        :aria-describedby="errors.email ? 'error-email' : undefined"
                        autocomplete="email"
                        @input="clearError('email')"
                      />
                      <span v-if="errors.email" id="error-email" class="field__error">
                        {{ errors.email }}
                      </span>
                    </div>
                  </div>
                </div>

                <div class="field">
                  <label class="field__label" for="contact-subject">
                    {{ t('contact.form.subjectLabel') }}
                  </label>
                  <input
                    id="contact-subject"
                    v-model="form.subject"
                    type="text"
                    class="field__control"
                    :class="{ 'is-invalid': errors.subject }"
                    :placeholder="t('contact.form.subjectPlaceholder')"
                    :aria-invalid="Boolean(errors.subject)"
                    :aria-describedby="errors.subject ? 'error-subject' : undefined"
                    @input="clearError('subject')"
                  />
                  <span v-if="errors.subject" id="error-subject" class="field__error">
                    {{ errors.subject }}
                  </span>
                </div>

                <div class="field">
                  <div class="field__head">
                    <label class="field__label" for="contact-message">
                      {{ t('contact.form.messageLabel') }}
                    </label>
                    <span class="field__counter">{{ form.message.length }} / 1000</span>
                  </div>
                  <textarea
                    id="contact-message"
                    v-model="form.message"
                    rows="4"
                    maxlength="1000"
                    class="field__control field__textarea"
                    :class="{ 'is-invalid': errors.message }"
                    :placeholder="t('contact.form.messagePlaceholder')"
                    :aria-invalid="Boolean(errors.message)"
                    :aria-describedby="errors.message ? 'error-message' : undefined"
                    @input="clearError('message')"
                  ></textarea>
                  <span v-if="errors.message" id="error-message" class="field__error">
                    {{ errors.message }}
                  </span>
                </div>

                <div v-if="status === 'error'" class="form__alert" role="alert">
                  <p class="form__alert-text">
                    <i class="pi pi-exclamation-triangle"></i>
                    {{ t('contact.form.errorText') }}
                  </p>
                  <a class="form__fallback" :href="mailtoFallbackHref">
                    <i class="pi pi-envelope"></i>
                    {{ t('contact.form.fallbackMailto') }}
                  </a>
                </div>

                <div class="form__actions">
                  <button
                    type="submit"
                    class="btn-cta"
                    :disabled="status === 'submitting'"
                  >
                    <i :class="status === 'submitting' ? 'pi pi-spin pi-spinner' : 'pi pi-send'"></i>
                    {{ status === 'submitting' ? t('contact.form.sending') : t('contact.form.submit') }}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
/* Left panel */
.info-panel {
  display: flex;
  flex-direction: column;
  gap: 0.9rem;
  height: 100%;
}

.availability {
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 1.05rem 1.25rem;
  border-radius: 14px;
  border: 1px solid var(--accent-soft-border);
  background: var(--accent-soft);
}

.availability__dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  flex-shrink: 0;
  background: var(--accent);
  box-shadow: 0 0 0 0 var(--accent-glow);
  animation: pulse-dot 2.2s infinite;
}

@keyframes pulse-dot {
  0% { box-shadow: 0 0 0 0 var(--accent-glow); }
  70% { box-shadow: 0 0 0 10px transparent; }
  100% { box-shadow: 0 0 0 0 transparent; }
}

.availability__body {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}

.availability__title {
  font-size: 0.88rem;
  font-weight: 700;
  color: var(--text);
}

.availability__meta {
  font-family: var(--font-mono);
  font-size: 0.74rem;
  color: var(--accent);
}

.channels {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  flex: 1;
}

.contact {
  display: flex;
  align-items: center;
  gap: 0.95rem;
  padding: 1.05rem 1.2rem;
  border-radius: 14px;
  border: 1px solid var(--border);
  background: var(--card-bg);
  box-shadow: var(--card-shadow);
  text-decoration: none;
  color: inherit;
  transition: transform 0.22s ease, border-color 0.22s ease, box-shadow 0.22s ease;
}

.contact--email {
  justify-content: space-between;
  gap: 0.75rem;
}

.contact__main {
  display: flex;
  align-items: center;
  gap: 0.95rem;
  min-width: 0;
  flex: 1;
  text-decoration: none;
  color: inherit;
}

a.contact:hover,
.contact--email:hover {
  transform: translateY(-2px);
  border-color: var(--accent-soft-border);
  box-shadow: var(--card-hover-shadow);
}

.contact__icon {
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  font-size: 1rem;
  flex-shrink: 0;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid var(--accent-soft-border);
}

.contact__body {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}

.contact__label {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.contact__value {
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.contact__arrow {
  margin-left: auto;
  font-size: 0.78rem;
  color: var(--muted);
  opacity: 0;
  transition: opacity 0.22s ease, transform 0.22s ease;
}

a.contact:hover .contact__arrow {
  opacity: 1;
  transform: translate(2px, -2px);
  color: var(--accent);
}

.contact__copy {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.44rem 0.72rem;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--subtle-bg);
  color: var(--text-2);
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
}

.contact__copy:hover,
.contact__copy.is-copied {
  color: var(--accent);
  border-color: var(--accent-soft-border);
  background: var(--accent-soft);
}

.contact__copy i {
  font-size: 0.75rem;
}

/* Right panel: Composer */
.composer {
  display: flex;
  flex-direction: column;
  height: 100%;
  border-radius: var(--radius);
  border: 1px solid var(--border);
  background: var(--card-bg);
  box-shadow: var(--card-shadow);
  overflow: hidden;
}

.composer__bar {
  display: flex;
  align-items: center;
  gap: 0.45rem;
  padding: 0.78rem 1.15rem;
  border-bottom: 1px solid var(--border);
  background: var(--subtle-bg);
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}
.dot--red { background: #ff5f57; }
.dot--yellow { background: #febc2e; }
.dot--green { background: #28c840; }

.composer__file {
  margin-left: 0.4rem;
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 600;
  color: var(--muted);
}

.composer__status {
  margin-left: auto;
  font-family: var(--font-mono);
  font-size: 0.68rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  color: var(--accent);
  background: var(--accent-soft);
  border: 1px solid var(--accent-soft-border);
}

.composer__body {
  padding: 1.5rem;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.form {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  flex: 1;
}

.form__honey {
  position: absolute;
  left: -9999px;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}

/* Topics */
.topics {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.topics__list {
  display: flex;
  flex-wrap: wrap;
  gap: 0.45rem;
}

.topic-chip {
  padding: 0.38rem 0.78rem;
  border-radius: 9px;
  border: 1px solid var(--border);
  background: var(--subtle-bg);
  color: var(--text-2);
  font-family: var(--font-mono);
  font-size: 0.74rem;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.2s ease, border-color 0.2s ease, background 0.2s ease;
}

.topic-chip:hover {
  border-color: var(--accent-soft-border);
  color: var(--accent);
}

.topic-chip.is-active {
  color: var(--accent);
  border-color: var(--accent-soft-border);
  background: var(--accent-soft);
}

/* Fields */
.field {
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
}

.field__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.field__label {
  font-family: var(--font-mono);
  font-size: 0.72rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: var(--muted);
}

.field__counter {
  font-family: var(--font-mono);
  font-size: 0.7rem;
  color: var(--muted);
}

.field__control {
  width: 100%;
  padding: 0.72rem 0.9rem;
  border-radius: 10px;
  border: 1px solid var(--border-strong);
  background: var(--surface-2);
  color: var(--text);
  font-family: inherit;
  font-size: 0.9rem;
  line-height: 1.5;
  outline: none;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;
}

.field__control::placeholder {
  color: var(--muted);
  opacity: 0.78;
}

.field__control:focus {
  border-color: var(--accent);
  background: var(--surface);
  box-shadow: 0 0 0 3px var(--accent-soft);
}

.field__control.is-invalid {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.14);
}

.field__textarea {
  resize: vertical;
  min-height: 112px;
}

.field__error {
  font-size: 0.76rem;
  font-weight: 600;
  color: #ef4444;
}

/* Alert & Fallback */
.form__alert {
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  padding: 0.9rem 1rem;
  border-radius: 10px;
  border: 1px solid rgba(239, 68, 68, 0.35);
  background: rgba(239, 68, 68, 0.08);
}

.form__alert-text {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  margin: 0;
  font-size: 0.82rem;
  line-height: 1.5;
  color: var(--text);
}

.form__alert-text i {
  color: #ef4444;
  margin-top: 0.15rem;
  flex-shrink: 0;
}

.form__fallback {
  display: inline-flex;
  align-items: center;
  gap: 0.45rem;
  align-self: flex-start;
  padding: 0.45rem 0.85rem;
  border-radius: 8px;
  border: 1px solid var(--accent-soft-border);
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 0.8rem;
  font-weight: 600;
  text-decoration: none;
  transition: background 0.2s ease;
}

.form__fallback:hover {
  background: var(--accent-soft-border);
}

/* Actions */
.form__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: auto;
  padding-top: 0.35rem;
}

.btn-cta {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.6rem;
  padding: 0.88rem 1.75rem;
  border: none;
  border-radius: 12px;
  font-family: inherit;
  font-size: 0.93rem;
  font-weight: 700;
  cursor: pointer;
  color: var(--accent-fg);
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  box-shadow: 0 16px 36px -16px var(--accent-glow);
  transition: transform 0.22s ease, box-shadow 0.22s ease, opacity 0.2s ease;
}

.btn-cta:hover:not(:disabled) {
  transform: translateY(-2px);
  box-shadow: 0 22px 44px -16px var(--accent-glow);
}

.btn-cta:disabled {
  opacity: 0.72;
  cursor: not-allowed;
}

/* Success state */
.composer__success {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  margin: auto;
  padding: 2rem 1rem;
  gap: 0.75rem;
}

.success__icon {
  display: grid;
  place-items: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  font-size: 1.4rem;
  color: var(--accent-fg);
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  box-shadow: 0 14px 32px -12px var(--accent-glow);
}

.success__title {
  margin: 0.25rem 0 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text);
}

.success__text {
  margin: 0 0 0.6rem;
  max-width: 380px;
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--muted);
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.65rem 1.15rem;
  border-radius: 10px;
  border: 1px solid var(--border);
  background: var(--subtle-bg);
  color: var(--text);
  font-family: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
  transition: border-color 0.2s ease, color 0.2s ease, background 0.2s ease;
}

.btn-secondary:hover {
  border-color: var(--accent-soft-border);
  color: var(--accent);
  background: var(--accent-soft);
}

@media (max-width: 575px) {
  .composer__body {
    padding: 1.15rem;
  }

  .contact__copy span {
    display: none;
  }

  .btn-cta {
    width: 100%;
  }
}
</style>