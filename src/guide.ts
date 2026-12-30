export interface GuideSteps {
  /** Shows three cells in a row, close up. */
  showLine(): void
  clearBoard(): void
  finish(): void
}

const STEPS = [
  {
    title: 'These cells are alive',
    text: 'They live, die and multiply by themselves, following three small rules. Want to see how?',
    button: 'Show me',
  },
  {
    title: 'Three cells in a row',
    text: 'The two ends have only 1 neighbor, so they die. The empty cells above and below the middle have 3, so they come alive. Press Next in the controls to see it.',
    button: 'Continue',
  },
  {
    title: 'Now it’s your turn',
    text: 'Draw anything on the board, then press Play.',
    button: 'Continue',
  },
  {
    title: 'That’s the whole game',
    text: 'Try the patterns in the menu. The glider gun is a good one to start with.',
    button: 'Start playing',
  },
]

/** A short introduction that moves on when the visitor does what it asks. */
export class Guide {
  private step = -1
  private drew = false
  private root = document.querySelector<HTMLElement>('#guide')!
  private panel = document.querySelector<HTMLElement>('#panel')!
  private title = document.querySelector<HTMLElement>('#guide-title')!
  private text = document.querySelector<HTMLElement>('#guide-text')!
  private nextButton = document.querySelector<HTMLButtonElement>('#guide-next')!
  private steps: GuideSteps
  private announce: (text: string) => void

  constructor(steps: GuideSteps, announce: (text: string) => void) {
    this.steps = steps
    this.announce = announce
    this.nextButton.addEventListener('click', () => this.show(this.step + 1))
    document.querySelector('#guide-skip')!.addEventListener('click', () => this.end())
  }

  start(): void {
    this.show(0)
  }

  /** Tells the guide what the visitor just did. */
  did(action: 'next' | 'draw' | 'play'): void {
    if (this.step === 1 && action === 'next') {
      this.text.textContent = 'The line turned! Press Next again and it turns back. Every pattern grows out of these rules.'
      this.announce(this.text.textContent)
    }
    if (this.step === 2 && action === 'draw') this.drew = true
    if (this.step === 2 && action === 'play' && this.drew) this.show(3)
  }

  end(): void {
    if (this.step < 0) return
    this.step = -1
    this.root.hidden = true
    this.panel.classList.remove('peek')
    this.steps.finish()
  }

  private show(step: number): void {
    if (step >= STEPS.length) return this.end()
    this.step = step
    this.drew = false
    const { title, text, button } = STEPS[step]
    this.title.textContent = title
    this.text.textContent = text
    this.nextButton.textContent = button
    this.root.hidden = false
    this.panel.classList.add('peek')
    if (step === 1) this.steps.showLine()
    if (step === 2) this.steps.clearBoard()
    if (step > 0) this.announce(`${title}. ${text}`)
  }
}
