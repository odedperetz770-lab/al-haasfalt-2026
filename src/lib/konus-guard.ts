/**
 * "Improve with AI" must return the customer's own text, better worded. When the draft makes no sense the model answers
 * the customer instead ("please provide a clearer draft"), and that sentence was saved as if the customer wrote it.
 */
const ANSWERS = [
  /(נא|אנא|יש) (לספק|להזין|לכתוב|להוסיף|לשתף|לשלוח) (לי |לנו )?(טיוטה|טקסט|נוסח|תיאור|פרטים נוספים)/,
  /לא (ניתן|הצלחתי|הצלחנו|אפשר) להבין את (הטקסט|הטיוטה|הכתוב|הנוסח)/,
  /(הטקסט|הטיוטה|הכתוב)( הנוכחי(ת)?)? (לא ברור|לא ברורה|אינו ברור|אינה ברורה|משובש|משובשת)/,
];
export const isAnswerNotRewrite = (text: string): boolean => ANSWERS.some((r) => r.test(text));
