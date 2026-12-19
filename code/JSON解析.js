// Loop over input items and add a new field called 'myNewField' to the JSON of each one

const content = $json.choices[0].message.content;

const result = JSON.parse(content);

return {
  json: result
};
