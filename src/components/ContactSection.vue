<script setup>
import { ref, reactive, computed, onUnmounted } from 'vue'
import { useI18n } from '@/i18n'

const { t } = useI18n()

const email = 'andres.sistemas98@gmail.com'
const linkedin = 'https://linkedin.com/in/andrés-godoy-b374a637a'
const github = 'https://github.com/Vinssmoke7'

const cards = [
  { key: 'email', icon: 'pi-envelope', value: email, href: `mailto:${email}` },
  { key: 'linkedin', icon: 'pi-linkedin', value: 'andr\u00e9s-godoy', href: linkedin, external: true },
  { key: 'github', icon: 'pi-github', value: 'github.com/Vinssmoke7', href: github, external: true },
  { key: 'location', icon: 'pi-map-marker', value: null, href: null },
]

const copiedEmail = ref(false)
const copiedMessage = ref(false)
let emailCopyTimer = null
let messageCopyTimer = null

const copyToClipboard = async (text) => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
    return
  }
  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.setAttribute('readonly', '')
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.select()
  document.execCommand('copy')
  document.body.removeChild(textarea)
}

const copyEmail = async () => {
  try {
    await copyToClipboard(email)
    copiedEmail.value = true
    if (emailCopyTimer) clearTimeout(emailCopyTimer)
    emailCopyTimer = setTimeout(() => {
      copiedEmail.value = false
    }, 2200)
  } catch {
    copiedEmail.value = false
  }
}

onUnmounted(() => {
  if (emailCopyTimer) clearTimeout(emailCopyTimer)
  if (messageCopyTimer) clearTimeout(messageCopyTimer)
})

const selectedTopic = ref('job')
const lastAutoSubject = ref('')
const status = ref('composing') // 'composing' | 'ready'

const form = reactive({
  name: '',
  subject: '',
  message: '',
})

const errors = reactive({
  subject: '',
  message: '',
})

const topics = computed(() => t('contact.form.topics'))
const activeTopicLabel = computed(
  () => topics.value.find((item) => item.id === selectedTopic.value)?.label || ''
)

const selectTopic = (topic) => {
  const currentSubject = form.subject.trim()
  selectedTopic.value = topic.id
  if (!currentSubject || currentSubject === lastAutoSubject.value) {
    form.subject = topic.defaultSubject
    lastAutoSubject.value = topic.defaultSubject
    errors.subject = ''
  }
}

const clearError = (field) => {
  if (errors[field]) errors[field] = ''
}

const validate = () => {
  errors.subject = form.subject.trim() ? '' : t('contact.form.errors.subjectRequired')
  errors.message =
    form.message.trim().length >= 10 ? '' : t('contact.form.errors.messageRequired')

  return !errors.subject && !errors.message
}

const composedSubject = computed(() => form.subject.trim())

const composedBody = computed(() => {
  const lines = [
    t('contact.form.draftGreeting'),
    '',
    form.message.trim(),
    '',
    '---',
    activeTopicLabel.value ? `${t('contact.form.draftTopicPrefix')} ${activeTopicLabel.value}` : '',
    form.name.trim() ? `${t('contact.form.draftRegards')} ${form.name.trim()}` : '',
  ].filter((line, idx, arr) => line !== '' || (idx > 0 && arr[idx - 1] !== ''))

  return lines.join('\n')
})

const gmailHref = computed(
  () =>
    `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(email)}&su=${encodeURIComponent(
      composedSubject.value
    )}&body=${encodeURIComponent(composedBody.value)}`
)

const mailtoHref = computed(
  () =>
    `mailto:${email}?subject=${encodeURIComponent(composedSubject.value)}&body=${encodeURIComponent(
      composedBody.value
    )}`
)

const handleSubmit = () => {
  if (!validate()) return
  window.open(gmailHref.value, '_blank', 'noopener,noreferrer')
  status.value = 'ready'
}

const copyDraftMessage = async () => {
  try {
    const fullText = `${composedSubject.value}\n\n${composedBody.value}`
    await copyToClipboard(fullText)
    copiedMessage.value = true
    if (messageCopyTimer) clearTimeout(messageCopyTimer)
    messageCopyTimer = setTimeout(() => {
      copiedMessage.value = false
    }, 2200)
  } catch {
    copiedMessage.value = false
  }
}

const editDraft = () => {
  status.value = 'composing'
}

const resetForm = () => {
  form.name = ''
  form.subject = ''
  form.message = ''
  lastAutoSubject.value = ''
  errors.subject = ''
  errors.message = ''
  copiedMessage.value = false
  status.value = 'composing'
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
                    :class="{ 'is-copied': copiedEmail }"
                    :aria-label="t('contact.copyEmail')"
                    :title="copiedEmail ? t('contact.copied') : t('contact.copyEmail')"
                    @click="copyEmail"
                  >
                    <i :class="copiedEmail ? 'pi pi-check' : 'pi pi-copy'"></i>
                    <span>{{ copiedEmail ? t('contact.copied') : t('contact.copyEmail') }}</span>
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

        <!-- Columna derecha: Compositor de mensaje directo a Gmail -->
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
              <div v-if="status === 'ready'" class="composer__ready" role="status" aria-live="polite">
                <span class="ready__icon">
                  <i class="pi pi-check"></i>
                </span>
                <h3 class="ready__title">{{ t('contact.form.readyTitle') }}</h3>
                <p class="ready__text">{{ t('contact.form.readyText') }}</p>

                <div class="ready__actions">
                  <a
                    class="btn-cta"
                    :href="gmailHref"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <i class="pi pi-external-link"></i>
                    {{ t('contact.form.openGmailAgain') }}
                  </a>

                  <a class="btn-secondary" :href="mailtoHref">
                    <i class="pi pi-envelope"></i>
                    {{ t('contact.form.fallbackMailto') }}
                  </a>

                  <button
                    type="button"
                    class="btn-secondary"
                    :class="{ 'is-copied': copiedMessage }"
                    @click="copyDraftMessage"
                  >
                    <i :class="copiedMessage ? 'pi pi-check' : 'pi pi-copy'"></i>
                    {{ copiedMessage ? t('contact.form.messageCopied') : t('contact.form.copyMessage') }}
                  </button>
                </div>

                <div class="ready__footer">
                  <button type="button" class="ready__link" @click="editDraft">
                    <i class="pi pi-pencil"></i>
                    {{ t('contact.form.editDraft') }}
                  </button>
                  <button type="button" class="ready__link" @click="resetForm">
                    <i class="pi pi-trash"></i>
                    {{ t('contact.form.newDraft') }}
                  </button>
                </div>
              </div>

              <form v-else class="form" novalidate @submit.prevent="handleSubmit">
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
                  <div class="col-sm-5">
                    <div class="field">
                      <label class="field__label" for="contact-name">
                        {{ t('contact.form.nameLabel') }}
                      </label>
                      <input
                        id="contact-name"
                        v-model="form.name"
                        type="text"
                        class="field__control"
                        :placeholder="t('contact.form.namePlaceholder')"
                        autocomplete="name"
                      />
                    </div>
                  </div>

                  <div class="col-sm-7">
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
                  </div>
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
                    rows="5"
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

                <div class="form__actions">
                  <button type="submit" class="btn-cta">
                    <i class="pi pi-send"></i>
                    {{ t('contact.form.submit') }}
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
  gap: 1.05rem;
  flex: 1;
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

.field__control:-webkit-autofill,
.field__control:-webkit-autofill:hover,
.field__control:-webkit-autofill:focus {
  -webkit-text-fill-color: var(--text);
  -webkit-box-shadow: 0 0 0 1000px var(--surface-2) inset;
  transition: background-color 5000s ease-in-out 0s;
  caret-color: var(--text);
}

.field__control.is-invalid {
  border-color: #ef4444;
  box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.14);
}

.field__textarea {
  resize: vertical;
  min-height: 132px;
}

.field__error {
  font-size: 0.76rem;
  font-weight: 600;
  color: #ef4444;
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
  text-decoration: none;
  cursor: pointer;
  color: var(--accent-fg);
  background: linear-gradient(135deg, var(--accent), var(--accent-2));
  box-shadow: 0 16px 36px -16px var(--accent-glow);
  transition: transform 0.22s ease, box-shadow 0.22s ease;
}

.btn-cta:hover {
  transform: translateY(-2px);
  box-shadow: 0 22px 44px -16px var(--accent-glow);
}

/* Ready state */
.composer__ready {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  margin: auto;
  padding: 1.5rem 0.75rem;
  gap: 0.75rem;
}

.ready__icon {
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

.ready__title {
  margin: 0.25rem 0 0;
  font-size: 1.15rem;
  font-weight: 700;
  color: var(--text);
}

.ready__text {
  margin: 0 0 0.5rem;
  max-width: 420px;
  font-size: 0.9rem;
  line-height: 1.6;
  color: var(--muted);
}

.ready__actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.65rem;
}

.btn-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.85rem 1.2rem;
  border-radius: 12px;
  border: 1px solid var(--border);
  background: var(--subtle-bg);
  color: var(--text);
  font-family: inherit;
  font-size: 0.86rem;
  font-weight: 600;
  text-decoration: none;
  cursor: pointer;
  transition: border-color 0.2s ease, color 0.2s ease, background 0.2s ease;
}

.btn-secondary:hover,
.btn-secondary.is-copied {
  border-color: var(--accent-soft-border);
  color: var(--accent);
  background: var(--accent-soft);
}

.ready__footer {
  display: flex;
  align-items: center;
  gap: 1.25rem;
  margin-top: 0.6rem;
}

.ready__link {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.35rem 0.5rem;
  border: none;
  background: none;
  color: var(--muted);
  font-family: var(--font-mono);
  font-size: 0.76rem;
  font-weight: 600;
  cursor: pointer;
  transition: color 0.2s ease;
}

.ready__link:hover {
  color: var(--accent);
}

@media (max-width: 575px) {
  .composer__body {
    padding: 1.15rem;
  }

  .contact__copy span {
    display: none;
  }

  .btn-cta,
  .ready__actions .btn-secondary {
    width: 100%;
  }
}
</style>