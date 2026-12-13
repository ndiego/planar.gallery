wp.blocks.registerBlockType('planar/gallery', {
  edit: function() {
    return wp.element.createElement('div', wp.blockEditor.useBlockProps(),
      'Planar Gallery · Automatically displays published artwork. Preview the site to use the viewer.');
  },
  save: function() { return null; }
});
