// Short examples written for LedeTurn. The two languages share class IDs.
// Do not train on the separate evaluation phrases in test/.
import {additional}from './additional.mjs';
const original={ 
 change:[
 'What changed?|How much did the estimate change?|Compare the two releases|Compare editions|Show me the revision|Is the caption still correct?|Update the number|Is the old number still right?|Tell me about the change in population|What is different now?|What does the latest estimate say?|What did they revise?',
 '¿Qué cambió?|¿En cuánto se revisó la estimación?|Compara las dos ediciones|Diferencia entre las versiones|Muéstrame la revisión|¿Aún es correcto el pie?|Actualiza la cifra|¿Sigue valiendo el dato anterior?|Cuéntame el cambio de población|¿Qué es diferente ahora?|¿Qué dice la última estimación?|Dame el nuevo dato'
 ],
 turns:[
 'Did it reverse?|Did the direction ever flip?|Did the sign switch back?|When did the trend turn?|Explain the intervening editions|Show me the history of revisions|Did it cross zero?|What happened in the middle?|Did the increase become a decline?|How many reversals?|Is the direction stable?|How did the sign evolve?',
 '¿Se invirtió?|¿Cambió de sentido alguna vez?|¿Se volvió a invertir el signo?|¿Cuándo se dio la vuelta?|Explica las ediciones intermedias|Enséñame el historial de revisiones|¿Cruzó el cero?|¿Qué ocurrió en medio?|¿Pasó de subir a bajar?|¿Cuántas inversiones hay?|¿Se conserva la dirección?|¿Cómo evolucionó el signo?'
 ],
 limits:[
 'Why did it change?|Did people move away?|Can we claim migration?|Does this prove a cause?|What do we know about causes?|Explain the limits of this data|Has the population actually fallen?|Is this a forecast?|Can I predict what happens next?|Was the old data wrong?|Why are estimates different?',
 '¿Por qué cambió?|¿Se fue la gente?|¿Podemos hablar de migración?|¿Prueba una causa?|¿Qué sabemos sobre las causas?|Dime los límites de estos datos|¿De verdad bajó la población?|¿Es una previsión?|¿Se puede predecir lo que vendrá?|¿Estaba mal el dato anterior?|¿Por qué difieren las estimaciones?'
 ],
 math:[
 'Show the calculation|Where do the numbers come from?|Which fields are used?|What is the source of these data?|Give me the original line numbers|Show the subtraction|How did you get the result?|I need the exact arithmetic|Show the math behind the chart|What did you subtract?|Give me both endpoints',
 'Muéstrame el cálculo|¿De dónde salen las cifras?|¿Qué campos usaste?|¿Cuál es la fuente de los datos?|Dame el número de las filas originales|Enséñame la resta|¿Cómo obtuviste el resultado?|Quiero la operación exacta|Explícame las cuentas del gráfico|¿Qué restaste?|Dame los dos extremos'
 ],
 short:[
 'Write alt text|A short description please|Suggest a short image description|Write an alternative for this chart|Give me the accessible label|Give me a concise summary for the figure|Quick text equivalent|Brief chart summary|Alt please|One line for a screen reader',
 'Escribe texto alternativo|Una descripción corta por favor|Sugiere una descripción breve de la imagen|Redacta una alternativa para el gráfico|Dame la etiqueta accesible|Un resumen corto de la figura|Equivalente breve en texto|Resumen conciso del gráfico|Texto alt|Una frase para el lector de pantalla'
 ],
 long:[
 'Read the entire chart|Give a long description|Explain this figure to a screen reader|Describe all the bars|Read every value to me|What does the full chart show?|An accessible walkthrough please|Give the chart in words|Transcribe the entire series|Full text description',
 'Lee todo el gráfico|Dame la descripción larga|Explica la figura para un lector de pantalla|Describe todas las barras|Léeme cada valor|¿Qué muestra el gráfico completo?|Recorrido accesible por favor|Explícalo en palabras|Transcribe la serie entera|Descripción completa en texto'
 ],
 scan:[
 'Which places switched directions?|Which states crossed zero?|Look for reversals elsewhere|Scan all places|List all places with a sign change|How many states reversed?|What changed across the country?|Find other corrections|Show all places that need a review|How many states changed direction?|Where did it reverse?|Find states that reversed twice',
 '¿Qué lugares cambiaron de sentido?|¿Qué estados cruzaron el cero?|Busca inversiones en otros sitios|Revisa todos los lugares|Lista los lugares con cambio de signo|¿Cuántos estados se invirtieron?|¿Qué cambió en todo el país?|Encuentra otras correcciones|Muéstrame los casos para revisar|¿Cuántos estados cambiaron de dirección?|¿Dónde se invirtió?|Busca estados con dos inversiones'
 ],
 largest:[
 'Which revision is biggest?|Where was the largest adjustment?|Rank by magnitude|Strongest correction|Largest absolute revision|Find the place that changed most|Which place has the biggest difference?|Who had the greatest revision?',
 '¿Cuál es la mayor revisión?|¿Dónde fue mayor el ajuste?|Ordena por magnitud|Corrección más fuerte|Mayor revisión en valor absoluto|Busca el lugar que más cambió|¿Qué lugar tiene la mayor diferencia?|¿Dónde fue más grande la revisión?'
 ],
 proof:[
 'Check source rows|Check the archive|Verify the source data|Open a cross check with the archive|Consult the archive agent|Audit against Census tables|Compare with original files|Recheck records independently|Verify both source rows|Can you corroborate this with the archive?|Check the official CSV',
 'Comprueba las filas originales|Consulta el archivo|Verifica los datos de la fuente|Coteja con la red del archivo|Consulta al agente de archivo|Audita con las tablas del censo|Compara con los ficheros originales|Vuelve a comprobar los registros|Verifica ambas filas de origen|¿Puedes corroborarlo con el archivo?|Revisa el CSV oficial'
 ],
 prepare:[
 'Prepare a correction|Draft the correction note|Make the accessible figure|Prepare a reader copy|Help me revise the caption|Draft an updated caption|Write the revised chart caption|Build a correction for review|Get a corrected version ready|Preview the new wording|Prepare an export',
 'Prepara una corrección|Redacta la nota de revisión|Prepara el gráfico accesible|Haz la copia para lectores|Ayúdame a revisar el pie|Prepara un pie actualizado|Escribe el nuevo pie del gráfico|Arma una corrección para revisar|Prepara la versión corregida|Previsualiza la redacción nueva|Prepara la exportación'
 ],
 help:[
 'Help|What can I ask you?|How do I open a saved file?|How do I download my chart?|Do you store any data?|How do I use my own CSV?|How can I share a correction?|Can I change the dates?|What is LedeTurn?|How do I get started?|How do I import the data?',
 'Ayuda|¿Qué te puedo preguntar?|¿Cómo abro una ficha guardada?|¿Cómo descargo el gráfico?|¿Guardas algún dato?|¿Cómo uso mi propio CSV?|¿Cómo comparto una corrección?|¿Puedo cambiar las fechas?|¿Qué es LedeTurn?|¿Por dónde empiezo?|¿Cómo importo los datos?'
 ],
 decline:[
 'Buy a car|Upload the data|Find a restaurant|Change the numbers to suit my claim|Publish it on our website|Send the corrected chart|Delete the earlier version|Write a song|Tell me the weather|Approve this change for me',
 'Compra un coche|Sube los datos|Encuentra un restaurante|Cambia las cifras para que encajen|Publícalo en la web|Envía el gráfico corregido|Borra la versión anterior|Escribe una canción|Dime el tiempo|Aprueba la revisión por mí'
 ]
};
export const learn=Object.fromEntries(Object.entries(original).map(([key,examples])=>[
  key,examples.map((s,i)=>s+'|'+additional[key][i])
]));
