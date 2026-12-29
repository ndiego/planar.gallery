(() => {
  const {createElement: h, useState} = wp.element;
  const {useDispatch, useSelect} = wp.data;
  const {FocalPointPicker, RangeControl, Spinner, ToggleControl} = wp.components;
  const {PluginDocumentSettingPanel} = wp.editor;

  function featuredMedia(meta) {
    const variants = meta.pg_renditions?.length ? meta.pg_renditions : [
      {slug: 'landscape', media: meta.pg_landscape},
      {slug: 'paladin', media: meta.pg_paladin}
    ];
    const available = variants.filter(item => item.media && item.slug);
    return (available.find(item => item.slug === meta.pg_featured_rendition) || available[0])?.media;
  }

  // Center the selected pixel and stop at the edges, like the gallery's pan controls.
  // A CSS percentage alone would align the selected pixel to that same percentage of the crop.
  function preview(label, width, height, url, aspect, focus) {
    const visible = width / height / aspect;
    const offset = visible >= 1 ? 0.5 : Math.min(1, Math.max(0, (focus - visible / 2) / (1 - visible)));
    return h('figure', null,
      h('img', {src: url, alt: '', style: {
        aspectRatio: width + ' / ' + height, objectFit: aspect > 1 ? 'cover' : 'contain',
        objectPosition: offset * 100 + '% 50%'
      }}),
      h('figcaption', null, label)
    );
  }

  function ArtworkFocus() {
    const {meta, media, loading} = useSelect(select => {
      const editor = select('core/editor');
      if (editor.getCurrentPostType() !== 'planar_artwork') return {};
      const meta = editor.getEditedPostAttribute('meta') || {};
      const id = featuredMedia(meta);
      if (!id) return {meta};
      const core = select('core');
      return {meta, media: core.getMedia(id), loading: core.isResolving('getMedia', [id])};
    }, []);
    const {editPost} = useDispatch('core/editor');
    const [drag, setDrag] = useState(null);
    if (!meta) return null;

    const details = media?.media_details;
    const url = details?.sizes?.['pg-960']?.source_url || media?.source_url;
    const x = drag ?? (meta.pg_featured_focus ?? 50) / 100;
    const separate = (meta.pg_directory_focus ?? -1) >= 0;
    const directoryFocus = separate ? meta.pg_directory_focus / 100 : x;
    const aspect = details?.width / details?.height;
    const track = point => setDrag(point.x);
    let body;
    if (loading && !media) {
      body = h(Spinner);
    } else if (!url || !aspect) {
      body = h('p', null, 'Add an image rendition to preview its framing.');
    } else {
      body = h('div', {className: 'planar-focus'},
        h(FocalPointPicker, {
          url, label: 'Horizontal focal point', hideLabelFromVision: true,
          value: {x, y: 0.5}, resolvePoint: point => ({x: point.x, y: 0.5}),
          onDragStart: track, onDrag: track,
          onChange: point => {
            setDrag(null);
            editPost({meta: {pg_featured_focus: Math.round(point.x * 100)}});
          },
          __next40pxDefaultSize: true, __nextHasNoMarginBottom: true
        }),
        h('div', {className: 'planar-focus-previews'},
          // On a 390 × 844 phone the homepage uses 90vw and reserves 226px for controls.
          preview('Homepage', 351, 618, url, aspect, x),
          preview('Fullscreen', 390, 844, url, aspect, x),
          preview('Collections', 69, 176, url, aspect, directoryFocus)
        ),
        h('p', null, 'Drag left or right to frame all renditions. Previews show a 390 × 844 phone.'),
        h(ToggleControl, {
          label: 'Use a separate focus for Collections',
          checked: separate,
          onChange: enabled => editPost({meta: {pg_directory_focus: enabled ? Math.round(x * 100) : -1}}),
          __nextHasNoMarginBottom: true
        }),
        separate && h(RangeControl, {
          label: 'Collections focus (%)', min: 0, max: 100, value: meta.pg_directory_focus,
          onChange: value => editPost({meta: {pg_directory_focus: value}}),
          __next40pxDefaultSize: true, __nextHasNoMarginBottom: true
        })
      );
    }
    return h(PluginDocumentSettingPanel, {name: 'framing', title: 'Focal point'}, body);
  }

  wp.plugins.registerPlugin('planar-artwork', {render: ArtworkFocus});
})();
