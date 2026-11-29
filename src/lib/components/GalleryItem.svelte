<script lang="ts">
	import type { GalleryPiece } from '$lib/data/site';

	type Props = { piece: GalleryPiece; onOpen: () => void };
	let { piece, onOpen }: Props = $props();
</script>

<!-- A button rather than a div so the gallery is keyboard-operable.
     Full colour, uniform square — no desaturation, no masonry. -->
<button class="gallery-item" data-cursor="View" onclick={onOpen}>
	<img src={piece.src} alt={piece.alt} loading="lazy" decoding="async" />
	<span class="info">
		<span class="name">{piece.name}</span>
		<span class="cat">{piece.category}</span>
	</span>
</button>

<style>
	.gallery-item {
		position: relative;
		overflow: hidden;
		border-radius: var(--radius-lg);
		background: var(--muted);
		border: 1px solid var(--border);
		cursor: pointer;
		aspect-ratio: 1;
		padding: 0;
		display: block;
		width: 100%;
		text-align: left;
	}

	.gallery-item img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		transition: transform 0.5s var(--ease-out-soft);
	}
	.gallery-item:hover img,
	.gallery-item:focus-visible img {
		transform: scale(1.04);
	}

	.info {
		position: absolute;
		left: 0;
		right: 0;
		bottom: 0;
		padding: 0.75rem;
		background: linear-gradient(0deg, rgb(0 0 0 / 0.75), transparent);
		color: #fff;
		opacity: 0;
		transform: translateY(0.5rem);
		transition:
			opacity 0.2s ease,
			transform 0.2s ease;
	}
	.gallery-item:hover .info,
	.gallery-item:focus-visible .info {
		opacity: 1;
		transform: translateY(0);
	}

	.info .name {
		display: block;
		font-size: 0.875rem;
		font-weight: 500;
		line-height: 1.25rem;
	}
	.info .cat {
		font-size: 0.75rem;
		line-height: 1rem;
		color: rgb(255 255 255 / 0.7);
		display: block;
	}

	@media (prefers-reduced-motion: reduce) {
		.gallery-item img,
		.info {
			transition: none;
		}
	}
</style>
