<?php

namespace ErnestDefoe\Homecoming;

/**
 * Homecoming's three Page Builder blocks, only when the Page Builder that is enabled has the
 * ErnestDefoe\ extender. An older one (the Linkrobins\ namespace, or a dev-main checkout that
 * composer's `conflict` cannot compare) gets no blocks instead of a fatal on every request
 * (mailwright.email, 2026-12-18). The pieces still reach the page through the other hosts.
 */
final class PageBuilderBlocks
{
    /** @return list<object> */
    public static function extenders(string $extender = 'ErnestDefoe\\PageBuilder\\Extend\\PageBuilderBlock'): array
    {
        if (! class_exists($extender)) {
            return [];
        }

        return array_map(fn (string $block) => new $extender($block), [
            Widget\WelcomeStripBlock::class,
            Widget\StatsCardBlock::class,
            Widget\CompactCardBlock::class,
        ]);
    }
}
