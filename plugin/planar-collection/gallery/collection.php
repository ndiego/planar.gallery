<?php defined( 'ABSPATH' ) || exit;
$planes = array_unique( array_column( $works, 'plane' ) );
$heading = $term->name;
$plane = count( $planes ) === 1 ? reset( $planes ) : '';
?>
<div class="collection-bar">
    <div>
        <h1><?php echo esc_html( $heading ); ?></h1>
        <p><?php if ( $plane ) : ?>Plane <span class="plane-name"><?php echo esc_html( $plane ); ?></span> <span aria-hidden="true"> · </span> <?php endif; ?><span id="print-count"><?php echo count( $works ); ?> AI-generated <?php echo count( $works ) === 1 ? 'print' : 'prints'; ?></span></p>
    </div>
</div>
<section class="works-grid" aria-label="All artworks">
    <?php foreach ( $works as $work_id => $item ) :
        $image = $item['renditions'][0]['image'];
        $sizes = $image['sizes'];
        $renditions = [];
        foreach ( $item['renditions'] as $r ) {
            $set = [];
            foreach ( $r['image']['sizes'] as $width => $src ) {
                $set[] = $src . ' ' . $width . 'w';
            }
            $renditions[] = [
                'print_code' => $r['print_code'], 'focus' => $item['focus'],
                'slug' => $r['slug'], 'src' => $r['image']['sizes'][960] ?? end( $r['image']['sizes'] ), 'set' => implode( ', ', $set ), 'alt' => $r['image']['alt'],
                'label' => $r['label'], 'original' => $r['image']['original'], 'width' => $r['image']['width'], 'height' => $r['image']['height'],
            ];
        }
        ?>
        <article class="work-item">
        <a class="work-link" href="<?php echo esc_url( $item['url'] ); ?>" data-images="<?php echo esc_attr( wp_json_encode( $renditions ) ); ?>">
            <span class="frame">
                <img width="1600" height="900" src="<?php echo esc_url( $sizes[960] ?? end( $sizes ) ); ?>" srcset="<?php echo esc_attr( $renditions[0]['set'] ); ?>" sizes="(max-width: 720px) 90vw, (max-width: 940px) 46vw, min(45vw, 850px)" loading="<?php echo $work_id === array_key_first( $works ) ? 'eager' : 'lazy'; ?>" alt="<?php echo esc_attr( $image['alt'] ); ?>">
            </span>
            <span class="legend">
                <span class="title"><?php echo esc_html( $item['title'] ); ?></span>
                <span>
                    <?php if ( ! empty( $item['draft'] ) ) : ?><span class="draft-label">Draft preview</span><?php endif; ?>
                    <span class="count"><?php echo esc_html( $renditions[0]['print_code'] ); ?></span>
                </span>
            </span>
        </a>
        <button type="button" class="expand" aria-haspopup="dialog" aria-label="Expand <?php echo esc_attr( $item['title'] ); ?>"><svg aria-hidden="true"><use href="#expand"/></svg></button>
        <?php if ( count( $renditions ) > 1 ) : ?>
            <div class="previews" role="group" aria-label="<?php echo esc_attr( 'Renditions of ' . $item['title'] ); ?>" hidden>
                <?php foreach ( $renditions as $i => $variant ) : ?>
                    <button type="button" aria-pressed="<?php echo $i === 0 ? 'true' : 'false'; ?>"><?php echo esc_html( $variant['label'] ); ?></button>
                <?php endforeach; ?>
            </div>
        <?php endif; ?>
        </article>
    <?php endforeach; ?>
</section>
